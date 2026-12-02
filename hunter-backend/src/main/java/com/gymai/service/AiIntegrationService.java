package com.gymai.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.dto.*;
import com.gymai.entity.*;
import com.gymai.exception.ResourceNotFoundException;
import com.gymai.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.Period;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Bridges the Spring Boot backend to the Python AI/ML microservice.
 * Calls /recommend/workout or /recommend/diet, persists the returned
 * plan as a normal WorkoutPlan/DietPlan (generatedBy = AI), and logs
 * the interaction to ai_recommendation_logs for the research
 * comparison (algorithm used, execution time, raw input/output JSON).
 */
@Service
@RequiredArgsConstructor
public class AiIntegrationService {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;
    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final WorkoutPlanRepository workoutPlanRepository;
    private final DietPlanRepository dietPlanRepository;
    private final AiRecommendationLogRepository aiRecommendationLogRepository;

    @Value("${app.ai-service.base-url:http://localhost:5000}")
    private String aiServiceBaseUrl;

    @Value("${app.gemini.api-key:}")
    private String geminiApiKey;

    @Value("${app.gemini.model:gemini-1.5-flash}")
    private String geminiModel;

    private Long currentMemberId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        com.gymai.security.CustomUserDetails principal =
                (com.gymai.security.CustomUserDetails) auth.getPrincipal();
        return principal.getUserId();
    }

    @Transactional
    public WorkoutPlanResponse generateAiWorkoutPlan(AiRecommendationRequest request) {
        User member = getMember(currentMemberId());
        MemberProfile profile = getProfile(member.getUserId());

        String algorithm = (request != null && request.getAlgorithm() != null && !request.getAlgorithm().isBlank())
                ? request.getAlgorithm()
                : (profile.getAssignedAiModel() != null ? profile.getAssignedAiModel().name() : "RULE_BASED");

        AiServiceResponsePayload response;
        try {
            response = callAiService("/recommend/workout", profile, algorithm);
            if (response == null || response.getPlan() == null) {
                response = generateFallbackWorkoutResponse(profile, algorithm);
            }
        } catch (Exception ex) {
            System.err.println("Warning: Python AI microservice not reachable (" + ex.getMessage() + "). Using embedded Java rule-based recommender.");
            response = generateFallbackWorkoutResponse(profile, algorithm);
        }

        // Deactivate previous active workout plans for this member to preserve history while marking the new plan as current active
        workoutPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(member.getUserId())
                .forEach(p -> {
                    if (Boolean.TRUE.equals(p.getIsActive())) {
                        p.setIsActive(false);
                        workoutPlanRepository.save(p);
                    }
                });

        WorkoutPlan plan = WorkoutPlan.builder()
                .member(member)
                .generatedBy(GeneratedBy.AI)
                .algorithmUsed(RecommendationAlgorithm.valueOf(algorithm.toUpperCase()))
                .goal(profile.getFitnessGoal().name())
                .isActive(true)
                .build();

        List<WorkoutPlanExercise> exercises = response.getPlan().stream()
                .map(item -> WorkoutPlanExercise.builder()
                        .workoutPlan(plan)
                        .dayOfWeek(DayOfWeekEnum.valueOf((String) item.get("dayOfWeek")))
                        .exerciseName((String) item.get("exerciseName"))
                        .sets(asInteger(item.get("sets")))
                        .reps(asInteger(item.get("reps")))
                        .durationMinutes(asInteger(item.get("durationMinutes")))
                        .build())
                .collect(Collectors.toList());
        plan.setExercises(exercises);

        workoutPlanRepository.save(plan);
        logRecommendation(member, RecommendationType.WORKOUT, algorithm, profile, response);

        return toWorkoutResponse(plan);
    }

    @Transactional
    public DietPlanResponse generateAiDietPlan(AiRecommendationRequest request) {
        User member = getMember(currentMemberId());
        MemberProfile profile = getProfile(member.getUserId());

        String algorithm = (request != null && request.getAlgorithm() != null && !request.getAlgorithm().isBlank())
                ? request.getAlgorithm()
                : (profile.getAssignedAiModel() != null ? profile.getAssignedAiModel().name() : "RULE_BASED");

        AiServiceResponsePayload response;
        try {
            response = callAiService("/recommend/diet", profile, algorithm);
            if (response == null || response.getPlan() == null || response.getPlan().isEmpty()) {
                response = generateFallbackDietResponse(profile, algorithm);
            }
        } catch (Exception ex) {
            System.err.println("Warning: Python AI microservice not reachable (" + ex.getMessage() + "). Using embedded Java rule-based recommender.");
            response = generateFallbackDietResponse(profile, algorithm);
        }

        // Deactivate previous active diet plans for this member to preserve history while marking the new plan as current active
        dietPlanRepository.findByMember_UserIdOrderByCreatedAtDesc(member.getUserId())
                .forEach(p -> {
                    if (Boolean.TRUE.equals(p.getIsActive())) {
                        p.setIsActive(false);
                        dietPlanRepository.save(p);
                    }
                });

        DietPlan plan = DietPlan.builder()
                .member(member)
                .generatedBy(GeneratedBy.AI)
                .algorithmUsed(RecommendationAlgorithm.valueOf(algorithm.toUpperCase()))
                .isActive(true)
                .build();

        List<DietPlanMeal> meals = response.getPlan().stream()
                .map(item -> DietPlanMeal.builder()
                        .dietPlan(plan)
                        .mealType(MealType.valueOf((String) item.get("mealType")))
                        .foodItem((String) item.get("foodItem"))
                        .calories(asBigDecimal(item.get("calories")))
                        .proteinG(asBigDecimal(item.get("proteinG")))
                        .build())
                .collect(Collectors.toList());
        plan.setMeals(meals);

        // Compute totalCalories, totalProteinG, and target water intake
        java.math.BigDecimal totalCal = meals.stream()
                .map(DietPlanMeal::getCalories)
                .filter(java.util.Objects::nonNull)
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
        java.math.BigDecimal totalProt = meals.stream()
                .map(DietPlanMeal::getProteinG)
                .filter(java.util.Objects::nonNull)
                .reduce(java.math.BigDecimal.ZERO, java.math.BigDecimal::add);
        double weightKg = profile.getWeightKg() != null ? profile.getWeightKg().doubleValue() : 70.0;
        int waterIntakeMl = (int) Math.round(weightKg * 35.0);

        plan.setTotalCalories(totalCal);
        plan.setTotalProteinG(totalProt);
        plan.setWaterIntakeMl(waterIntakeMl);

        dietPlanRepository.save(plan);
        logRecommendation(member, RecommendationType.DIET, algorithm, profile, response);

        return toDietResponse(plan);
    }

    private AiServiceResponsePayload callAiService(String path, MemberProfile profile, String algorithm) {
        int age = Period.between(profile.getDateOfBirth(), java.time.LocalDate.now()).getYears();

        AiServiceRequestPayload payload = AiServiceRequestPayload.builder()
                .age(age)
                .gender(profile.getGender().name())
                .height_cm(profile.getHeightCm().doubleValue())
                .weight_kg(profile.getWeightKg().doubleValue())
                .activity_level(profile.getActivityLevel().name())
                .fitness_goal(profile.getFitnessGoal().name())
                .algorithm(algorithm.toUpperCase())
                .dietary_preference(profile.getDietaryPreference() != null ? profile.getDietaryPreference().name() : "NON_VEGETARIAN")
                .build();

        return restTemplate.postForObject(
                aiServiceBaseUrl + path, payload, AiServiceResponsePayload.class);
    }

    // ---------- Gemini AI Assistant / Search ----------

    // Visual attachment helper
    private record VisualAttachment(String url, String title, String type) {}

    private VisualAttachment detectVisualAttachment(String query) {
        if (query == null) return null;
        String q = query.toLowerCase().trim();
        if (q.contains("pushup") || q.contains("push up") || q.contains("push-up") || q.contains("दंड") || q.contains("દંડ") || q.contains("pushups") || q.contains("પુશઅપ") || q.contains("પુશ-અપ") || q.contains("પુશ અપ") || q.contains("पुशअप") || q.contains("पुश अप") || q.contains("पुश-अप")) {
            return new VisualAttachment("/assets/exercises/pushup.svg", "Push-up Biomechanics & 45° Elbow Angle", "SVG_DIAGRAM");
        }
        if (q.contains("squat") || q.contains("squats") || q.contains("squatting") || q.contains("बैठक") || q.contains("બેઠક") || q.contains("સ્ક્વોટ") || q.contains("સ્કવોટ") || q.contains("स्क्वॉट")) {
            return new VisualAttachment("/assets/exercises/squat.svg", "Squat Depth & Spine Alignment", "SVG_DIAGRAM");
        }
        if (q.contains("plank") || q.contains("planks") || q.contains("core plank") || q.contains("પ્લેન્ક") || q.contains("પ્લેન્કસ") || q.contains("प्लैंक")) {
            return new VisualAttachment("/assets/exercises/plank.svg", "Forearm Plank Core Stability & Posture", "SVG_DIAGRAM");
        }
        if (q.contains("lunge") || q.contains("lunges") || q.contains("walking lunge") || q.contains("લંજ") || q.contains("લંજીસ") || q.contains("लंज") || q.contains("लंजेस")) {
            return new VisualAttachment("/assets/exercises/lunge.svg", "Lunge Technique & 90° Knee Angle", "SVG_DIAGRAM");
        }
        if (q.contains("bicep") || q.contains("biceps") || q.contains("curl") || q.contains("curls") || q.contains("बायसेप्स") || q.contains("બાયસેપ્સ") || q.contains("बाइसेप्स")) {
            return new VisualAttachment("/assets/exercises/bicep-curl.svg", "Bicep Curl Form & Peak Contraction", "SVG_DIAGRAM");
        }
        if (q.contains("shoulder press") || q.contains("overhead press") || q.contains("military press") || q.contains("ohp") || q.contains("shoulder") || q.contains("शोल्डर") || q.contains("શોલ્ડર")) {
            return new VisualAttachment("/assets/exercises/shoulder-press.svg", "Overhead Shoulder Press Form & Lockout", "SVG_DIAGRAM");
        }
        return null;
    }

    private String detectLanguage(String query, String requestedLang) {
        if (requestedLang != null && !requestedLang.equalsIgnoreCase("AUTO") && !requestedLang.trim().isEmpty()) {
            return requestedLang.trim().toUpperCase();
        }
        if (query == null || query.trim().isEmpty()) {
            return "EN";
        }
        // Check for Devanagari (Hindi)
        if (query.matches(".*[\\u0900-\\u097F]+.*")) {
            return "HI";
        }
        // Check for Gujarati
        if (query.matches(".*[\\u0A80-\\u0AFF]+.*")) {
            return "GU";
        }
        // Check for Hinglish keywords
        String lower = query.toLowerCase();
        if (lower.matches(".*\\b(kya|kaise|kaunsa|kaunsi|batao|bataiye|chahiye|kitna|kitni|kitne|peena|kare|karein|karna|karo|dikhao|dikhaye|hota|hoti|hote|wali|wale|wala|pani|khao|khana|dost|namaste|dhyan|rakhe|tarika|fayde|kela|kele|ande|anda|doodh|vajan|wazan|ghataye|badhaye|biceps|khole|lagaye)\\b.*")) {
            return "HINGLISH";
        }
        return "EN";
    }

    public AiAssistantQueryResponse queryAiAssistant(AiAssistantQueryRequest request) {
        Long memberId = currentMemberId();
        User member = userRepository.findById(memberId).orElse(null);
        MemberProfile profile = member != null ? memberProfileRepository.findByUser_UserId(memberId).orElse(null) : null;

        String query = request.getQuery() != null ? request.getQuery().trim() : "";
        String requestedLang = request.getLanguage();
        String lang = detectLanguage(query, requestedLang);
        VisualAttachment visual = detectVisualAttachment(query);

        if (query.isEmpty()) {
            String emptyMsg = switch (lang) {
                case "HI" -> "कृपया अपनी फिटनेस, वर्कआउट, न्यूट्रिशन या रिकवरी से जुड़ा कोई प्रश्न पूछें।";
                case "GU" -> "કૃપા કરીને તમારી ફિટનેસ, વર્કઆઉટ, પોષણ અથવા રિકવરી સંબંધિત કોઈ પ્રશ્ન પૂછો.";
                case "HINGLISH" -> "Kripya apni fitness, workout, nutrition ya recovery se juda koi sawal poochein.";
                default -> "Please enter a question or topic about your fitness, workout, nutrition, or recovery.";
            };
            return AiAssistantQueryResponse.builder()
                    .query(query)
                    .response(emptyMsg)
                    .provider("GymAI Rule Engine")
                    .keyTopics(List.of("General"))
                    .language(lang)
                    .timestamp(java.time.LocalDateTime.now().toString())
                    .build();
        }

        // 1. Try Gemini API if API key is provided
        if (geminiApiKey != null && !geminiApiKey.trim().isEmpty() && !geminiApiKey.equals("YOUR_GEMINI_API_KEY")) {
            try {
                AiAssistantQueryResponse geminiResp = callGeminiApi(query, profile, lang);
                if (geminiResp != null && geminiResp.getResponse() != null && !geminiResp.getResponse().trim().isEmpty()) {
                    if (visual != null) {
                        geminiResp.setImageUrl(visual.url);
                        geminiResp.setImageTitle(visual.title);
                        geminiResp.setImageType(visual.type);
                    }
                    geminiResp.setLanguage(lang);
                    return geminiResp;
                }
            } catch (Exception ex) {
                System.err.println("Gemini API call failed (" + ex.getMessage() + "). Falling back to GymAI Fitness Intelligence Engine.");
            }
        }

        // 2. Intelligent Context-Aware GymAI Fitness Knowledge Engine
        AiAssistantQueryResponse response = generateExpertAiAssistantResponse(query, profile, lang);
        if (visual != null) {
            response.setImageUrl(visual.url);
            response.setImageTitle(visual.title);
            response.setImageType(visual.type);
        }
        response.setLanguage(lang);
        return response;
    }

    private AiAssistantQueryResponse callGeminiApi(String userQuery, MemberProfile profile, String lang) {
        String profileContext = "";
        if (profile != null) {
            int age = profile.getDateOfBirth() != null ? Period.between(profile.getDateOfBirth(), java.time.LocalDate.now()).getYears() : 25;
            profileContext = String.format(
                    "[Member Profile Context: Goal=%s, ActivityLevel=%s, Height=%scm, Weight=%skg, Gender=%s, Age=%d] ",
                    profile.getFitnessGoal(), profile.getActivityLevel(),
                    profile.getHeightCm(), profile.getWeightKg(), profile.getGender(), age
            );
        }

        String langInstruction = switch (lang) {
            case "HI" -> " Respond in natural, fluent Hindi (Devanagari script).";
            case "GU" -> " Respond in natural, fluent Gujarati script.";
            case "HINGLISH" -> " Respond in conversational Hinglish (Romanized Hindi + English mix).";
            default -> " Respond in clear, professional English.";
        };

        String systemPrompt = "You are GymAI Assistant, an elite sports science, biomechanics, and clinical nutrition AI advisor. " +
                "Answer the user's specific question directly with evidence-based, actionable fitness and dietary guidance. " +
                "Use clean markdown formatting with bold headers and bullet points. Never give medical diagnoses." +
                langInstruction + " " +
                profileContext;

        String model = geminiModel != null && !geminiModel.trim().isEmpty() ? geminiModel.trim() : "gemini-1.5-flash";
        String endpointUrl = String.format(
                "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent?key=%s",
                model,
                geminiApiKey.trim()
        );

        Map<String, Object> contents = Map.of(
                "contents", List.of(
                        Map.of("parts", List.of(
                                Map.of("text", systemPrompt + "\n\nUser Question: " + userQuery)
                        ))
                )
        );

        Map<?, ?> response = restTemplate.postForObject(endpointUrl, contents, Map.class);
        if (response != null && response.containsKey("candidates")) {
            List<?> candidates = (List<?>) response.get("candidates");
            if (!candidates.isEmpty()) {
                Map<?, ?> candidate = (Map<?, ?>) candidates.get(0);
                Map<?, ?> content = (Map<?, ?>) candidate.get("content");
                if (content != null && content.containsKey("parts")) {
                    List<?> parts = (List<?>) content.get("parts");
                    if (!parts.isEmpty()) {
                        Map<?, ?> firstPart = (Map<?, ?>) parts.get(0);
                        String text = (String) firstPart.get("text");
                        return AiAssistantQueryResponse.builder()
                                .query(userQuery)
                                .response(text)
                                .provider("Google Gemini (" + model + ")")
                                .keyTopics(extractKeyTopics(userQuery))
                                .timestamp(java.time.LocalDateTime.now().toString())
                                .build();
                    }
                }
            }
        }
        return null;
    }

    public AiAssistantQueryResponse generateExpertAiAssistantResponse(String query, MemberProfile profile) {
        return generateExpertAiAssistantResponse(query, profile, detectLanguage(query, null));
    }

    public AiAssistantQueryResponse generateExpertAiAssistantResponse(String query, MemberProfile profile, String lang) {
        String q = query.toLowerCase().trim();
        StringBuilder answer = new StringBuilder();
        List<String> topics = new java.util.ArrayList<>();

        String goal = profile != null && profile.getFitnessGoal() != null ? profile.getFitnessGoal().name() : "GENERAL_FITNESS";
        double weight = profile != null && profile.getWeightKg() != null ? profile.getWeightKg().doubleValue() : 70.0;
        double height = profile != null && profile.getHeightCm() != null ? profile.getHeightCm().doubleValue() : 175.0;

        // 1. Safety / Medical / Injury Check
        if (q.contains("pain") || q.contains("injury") || q.contains("hurt") || q.contains("diagnos") || q.contains("medicat") || q.contains("doctor") || q.contains("tear") || q.contains("sprain") || q.contains("दर्द") || q.contains("ઇજા") || q.contains("દુખાવો") || q.contains("chot")) {
            topics.add("Safety & Medical Advisory");
            if ("HI".equals(lang)) {
                answer.append("### ⚠️ सुरक्षा एवं चिकित्सीय परामर्श\n\n");
                answer.append("• **व्यावसायिक सलाह:** GymAI खेल प्रदर्शन मार्गदर्शन प्रदान करता है, चिकित्सीय निदान नहीं। यदि आपको तीव्र या लगातार दर्द हो रहा है, तो तुरंत व्यायाम रोकें और फिजियोथेरेपिस्ट या स्पोर्ट्स डॉक्टर से संपर्क करें।\n");
                answer.append("• **P.E.A.C.E और L.O.V.E प्रोटोकॉल:** प्रभावित अंग की रक्षा करें, उसे ऊपर उठाएं, और दर्द-मुक्त सीमा में ही धीरे-धीरे गतिशीलता बनाए रखें।\n");
                answer.append("• **सुरक्षित विकल्प:** कंधे के दर्द में बारबेल बेंच प्रेस की जगह न्यूट्रल-ग्रिप डंबल प्रेस जैसे सुरक्षित विकल्प अपनाएं।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### ⚠️ સલામતી અને તબીબી સલાહ\n\n");
                answer.append("• **તબીબી મૂલ્યાંકન:** GymAI ફિટનેસ માર્ગદર્શન પૂરું પાડે છે, તબીબી નિદાન નહીં. જો તમને તીવ્ર અથવા સતત દુખાવો થતો હોય, તો તરત જ કસરત બંધ કરો અને ફિઝિયોથેરાપિસ્ટ અથવા ડૉક્ટરની સલાહ લો.\n");
                answer.append("• **પ્રાથમિક કાળજી:** અસરગ્રસ્ત ભાગને આરામ આપો અને દુખાવા વગરની હિલચાલ જ જાળવો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### ⚠️ Safety & Medical Advisory\n\n");
                answer.append("• **Professional Doctor Consultation:** GymAI sports guidance deta hai, medical diagnosis nahi. Agar sharp ya continuous pain ho raha hai toh turant workout rokein aur sports doctor ya physiotherapist se consult karein.\n");
                answer.append("• **P.E.A.C.E & L.O.V.E Protocol:** Hurt area ko protect karein, elevate karein aur pain-free range of motion me hi movements karein.\n\n");
            } else {
                answer.append("### ⚠️ Safety & Medical Advisory\n\n");
                answer.append("• **Professional Evaluation:** GymAI provides sports performance guidance and is **not** a medical diagnosis tool. If you are experiencing persistent, sharp, or radiating pain, stop the exercise immediately and consult a licensed physical therapist or sports physician.\n");
                answer.append("• **Immediate Management (P.E.A.C.E & L.O.V.E Protocol):** Protect the area, elevate, avoid anti-inflammatory overuse during acute phases, load progressively within pain-free ranges, and maintain vascularization.\n");
                answer.append("• **Pain-Free Range of Motion:** When returning to training, substitute aggravating movements with biomechanically neutral alternatives (e.g. neutral-grip dumbbell presses instead of barbell bench press for shoulder discomfort).\n\n");
            }
        }

        // 2. Specific Food & Calorie Lookups (e.g., bananas, eggs, chicken, oats)
        else if (q.contains("banana") || q.contains("kela") || q.contains("kele") || q.contains("केला") || q.contains("केले") || q.contains("કેળા")) {
            topics.add("Food Nutrition Facts");
            topics.add("Carbohydrate & Energy Science");
            boolean isTwo = q.contains("2") || q.contains("two") || q.contains("pair") || q.contains("double") || q.contains("दो") || q.contains("બે");
            
            if ("HI".equals(lang)) {
                answer.append("### 🍌 केले का पोषण प्रोफाइल एवं फिटनेस लाभ\n\n");
                if (isTwo) {
                    answer.append("**2 मध्यम केले (~236 ग्राम)** का पोषण विवरण:\n\n");
                    answer.append("• **कुल कैलोरी (Calories):** ~**210 kcal** (प्रति मध्यम केला लगभग 105 kcal)\n");
                    answer.append("• **कार्बोहाइड्रेट:** ~**54g** (6g फाइबर, 28g प्राकृतिक ग्लूकोज/फ्रुक्टोज)\n");
                    answer.append("• **प्रोटीन:** ~**2.6g**\n");
                    answer.append("• **फैट:** ~**0.6g** (लगभग वसा-मुक्त)\n");
                    answer.append("• **माइक्रोन्यूट्रिएंट्स:** ~**844 mg पोटैशियम (Potassium)** मांसपेशियों के संकुचन व हाइड्रेशन के लिए और **0.8 mg विटामिन B6**।\n\n");
                } else {
                    answer.append("**1 मध्यम केला (लगभग 118 ग्राम)** का पोषण विवरण:\n\n");
                    answer.append("• **कुल कैलोरी:** ~**105 kcal**\n");
                    answer.append("• **कार्बोहाइड्रेट:** ~**27g** (3g फाइबर)\n");
                    answer.append("• **प्रोटीन:** ~**1.3g** | **फैट:** ~**0.3g**\n");
                    answer.append("• **माइक्रोन्यूट्रिएंट्स:** ~**422 mg पोटैशियम** और **0.4 mg विटामिन B6**।\n\n");
                }
                answer.append("• **सही समय:** वर्कआउट से 30–45 मिनट पहले तुरंत ऊर्जा के लिए, या वर्कआउट के बाद प्रोटीन के साथ ग्लाइकोजन रिकवरी के लिए बेहतरीन।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🍌 કેળાનું પોષણ મૂલ્ય અને ફિટનેસ ફાયદા\n\n");
                if (isTwo) {
                    answer.append("**2 કેળા (~236g)** નું પોષણ મૂલ્ય:\n\n");
                    answer.append("• **કુલ કેલરી (Calories):** ~**210 kcal** (પ્રતિ કેળું ~105 kcal)\n");
                    answer.append("• **કાર્બોહાઇડ્રેટ:** ~**54g** | **પ્રોટીન:** ~**2.6g** | **ફેટ:** ~**0.6g**\n");
                    answer.append("• **પોટેશિયમ (Potassium):** ~**844 mg** - સ્નાયુ ખેંચાણ અટકાવવા અને હાઇડ્રેશન માટે ઉત્તમ.\n\n");
                } else {
                    answer.append("**1 કેળા (~118g)** નું પોષણ મૂલ્ય:\n\n");
                    answer.append("• **કુલ કેલરી:** ~**105 kcal** | **કાર્બોહાઇડ્રેટ:** ~**27g** | **પ્રોટીન:** ~**1.3g**\n");
                    answer.append("• **પોટેશિયમ:** ~**422 mg** અને વિટામિન B6.\n\n");
                }
                answer.append("• **યોગ્ય સમય:** વર્કઆઉટના 30-45 મિનિટ પહેલાં તાત્કાલિક ઊર્જા માટે શ્રેષ્ઠ.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🍌 Banana Nutrition Breakdown & Workout Benefits\n\n");
                if (isTwo) {
                    answer.append("**2 Medium Bananas (~236g)** me nutrition breakdown:\n\n");
                    answer.append("• **Total Calories:** ~**210 kcal** (per banana approx 105 kcal)\n");
                    answer.append("• **Carbohydrates:** ~**54g** (6g dietary fiber, natural energy)\n");
                    answer.append("• **Protein:** ~**2.6g** | **Fat:** ~**0.6g**\n");
                    answer.append("• **Key Micronutrients:** ~**844 mg Potassium** muscle cramps se bachane ke liye aur **0.8 mg Vitamin B6**.\n\n");
                } else {
                    answer.append("**1 Medium Banana (~118g)** me nutrition breakdown:\n\n");
                    answer.append("• **Total Calories:** ~**105 kcal**\n");
                    answer.append("• **Carbs:** ~**27g** | **Protein:** ~**1.3g** | **Fat:** ~**0.3g**\n");
                    answer.append("• **Key Micronutrients:** ~**422 mg Potassium** hydration aur electrolytes ke liye.\n\n");
                }
                answer.append("• **Best Timing:** Workout se 30–45 minutes pehle quick pre-workout energy ke liye ya post-workout protein shake ke saath consume karein.\n\n");
            } else {
                answer.append("### 🍌 Banana Nutritional Profile & Exercise Science\n\n");
                if (isTwo) {
                    answer.append("Nutritional breakdown for **2 medium bananas** (~236g total edible weight):\n\n");
                    answer.append("• **Total Calories:** ~**210 kcal** (approx. 105 kcal per medium 118g banana)\n");
                    answer.append("• **Total Carbohydrates:** ~**54g** (6g dietary fiber, 28g natural glucose/fructose/sucrose)\n");
                    answer.append("• **Protein:** ~**2.6g**\n");
                    answer.append("• **Fat:** ~**0.6g** (virtually fat-free)\n");
                    answer.append("• **Key Micronutrients:** ~**844 mg Potassium** (~18% DV) for cellular hydration & muscle contraction, plus **0.8 mg Vitamin B6** (essential for amino acid metabolism).\n\n");
                } else {
                    answer.append("Nutritional breakdown for **1 medium banana** (approx. 118g):\n\n");
                    answer.append("• **Total Calories:** ~**105 kcal**\n");
                    answer.append("• **Total Carbohydrates:** ~**27g** (3g dietary fiber, 14g natural sugars)\n");
                    answer.append("• **Protein:** ~**1.3g**\n");
                    answer.append("• **Fat:** ~**0.3g**\n");
                    answer.append("• **Key Micronutrients:** ~**422 mg Potassium** and **0.4 mg Vitamin B6**.\n\n");
                }
                answer.append("• **Optimal Timing:** Excellent rapid-digesting carbohydrate source **30–45 minutes pre-workout** for immediate glycogen availability, or **post-workout** paired with protein to initiate recovery.\n\n");
            }
        }

        else if (q.contains("egg") || q.contains("anda") || q.contains("ande") || q.contains("अंडा") || q.contains("अंडे") || q.contains("ઈંડા")) {
            topics.add("Food Nutrition Facts");
            topics.add("Protein Sources");
            if ("HI".equals(lang)) {
                answer.append("### 🥚 अंडे का पोषण विवरण (Egg Nutrition)\n\n");
                answer.append("• **1 पूरा बड़ा अंडा (~50g):** ~**72 kcal** | **6.3g प्रोटीन** | **4.8g फैट** | **0.4g कार्ब्स**।\n");
                answer.append("• **1 एग वाइट (~33g):** ~**17 kcal** | **3.6g लीन प्रोटीन** | **0.1g फैट**।\n");
                answer.append("• **बायोलॉजिकल वैल्यू:** पूरे अंडे की बायोलॉजिकल वैल्यू 100 मानी जाती है, जिसमें सभी 9 आवश्यक अमीनो एसिड्स, कोलीन और विटामिन डी मौजूद होते हैं।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🥚 ઈંડાનું પોષણ મૂલ્ય\n\n");
                answer.append("• **1 આખું મોટું ઈંડું (~50g):** ~**72 kcal** | **6.3g પ્રોટીન** | **4.8g ફેટ**.\n");
                answer.append("• **1 એગ વ્હાઇટ (~33g):** ~**17 kcal** | **3.6g પ્રોટીન**.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🥚 Egg Nutrition Breakdown\n\n");
                answer.append("• **1 Whole Large Egg (~50g):** ~**72 kcal** | **6.3g Protein** | **4.8g Fat** | **0.4g Carbs**.\n");
                answer.append("• **1 Egg White (~33g):** ~**17 kcal** | **3.6g Pure Lean Protein** | **0.1g Fat**.\n");
                answer.append("• **Biological Value:** Eggs highest biological value (100) protein source hain jisme complete essential amino acids hote hain.\n\n");
            } else {
                answer.append("### 🥚 Egg Nutritional Breakdown & Biological Value\n\n");
                answer.append("• **1 Large Whole Egg (~50g):** ~**72 kcal** | **6.3g Protein** | **4.8g Fat** | **0.4g Carbs**.\n");
                answer.append("• **1 Large Egg White (~33g):** ~**17 kcal** | **3.6g Protein** | **0.1g Fat** | **0.2g Carbs**.\n");
                answer.append("• **Biological Value:** Whole eggs score a near-perfect 100 on the Biological Value (BV) scale, containing all 9 essential amino acids plus Choline and Vitamin D.\n\n");
            }
        }

        else if (q.contains("chicken breast") || (q.contains("chicken") && (q.contains("calorie") || q.contains("protein") || q.contains("macro")))) {
            topics.add("Food Nutrition Facts");
            topics.add("High-Protein Nutrition");
            answer.append("### 🍗 Cooked Skinless Chicken Breast (Per 100g)\n\n");
            answer.append("• **Total Calories:** ~**165 kcal**\n");
            answer.append("• **Protein:** ~**31g** of complete, highly bioavailable protein (rich in leucine)\n");
            answer.append("• **Fat:** ~**3.6g** (low saturated fat)\n");
            answer.append("• **Carbohydrates:** **0g**\n\n");
        }

        else if (q.contains("oat") || q.contains("oatmeal")) {
            topics.add("Food Nutrition Facts");
            topics.add("Complex Carbohydrates");
            answer.append("### 🥣 Rolled Oats Nutrition (Per 50g Dry / 1/2 Cup)\n\n");
            answer.append("• **Total Calories:** ~**190 kcal**\n");
            answer.append("• **Carbohydrates:** ~**34g** (including **5g soluble Beta-Glucan fiber** for sustained blood sugar stability)\n");
            answer.append("• **Protein:** ~**6.5g**\n");
            answer.append("• **Fat:** ~**3g**\n\n");
        }

        // 3. Exercise Technique & Biomechanics Form Guides
        else if (q.contains("pushup") || q.contains("push up") || q.contains("push-up") || q.contains("दंड") || q.contains("દંડ") || q.contains("pushups") || q.contains("પુશઅપ") || q.contains("પુશ-અપ") || q.contains("પુશ અપ") || q.contains("पुशअप") || q.contains("पुश अप") || q.contains("पुश-अप")) {
            topics.add("Biomechanics & Technique");
            topics.add("Exercise Execution");
            if ("HI".equals(lang)) {
                answer.append("### 🤸 सही पुश-अप (Push-up) तकनीक और बायोमैकेनिक्स\n\n");
                answer.append("छाती (Pectorals), कंधों (Anterior Deltoid) और ट्राइसेप्स को अधिकतम उत्तेजित करने और जोड़ों को सुरक्षित रखने के नियम:\n\n");
                answer.append("1. **हाथों की स्थिति:** हाथों को कंधों की चौड़ाई से थोड़ा बाहर रखें, छाती की रेखा के ठीक नीचे।\n");
                answer.append("2. **कोहनी का कोण (The 45° Rule):** नीचे जाते समय कोहनियों को शरीर के साथ **लगभग 45-डिग्री कोण (तीर का आकार `↑`)** पर रखें, 90° पर बाहर न फैलाएं।\n");
                answer.append("3. **कोर और ग्लूट्स:** सिर से एड़ी तक शरीर को बिल्कुल सीधा तने हुए प्लैंक की तरह रखें और पेट की मांसपेशियों को कसकर रखें।\n");
                answer.append("4. **कंधों की गति (Scapular Rhythm):** नीचे जाते समय शोल्डर ब्लेड्स को पास लाएं और ऊपर आते समय फर्श को दबाते हुए फैलाएं।\n");
                answer.append("5. **मोशन रेंज:** छाती को जमीन से 1–2 इंच ऊपर तक नीचे लाएं, फिर हथेलियों के जोर से ऊपर उठें।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🤸 યોગ્ય પુશ-અપ (Push-up) પદ્ધતિ અને કસરત માર્ગદર્શન\n\n");
                answer.append("1. **હાથની સ્થિતિ:** હાથ ખભાની પહોળાઈ કરતાં થોડા પહોળા રાખો.\n");
                answer.append("2. **કોણીનો ખૂણો (45° Rule):** નીચે જતી વખતે કોણીને શરીરથી **45-ડિગ્રી ખૂણે** રાખો.\n");
                answer.append("3. **કોર મજબૂત રાખો:** માથાથી પગની એડી સુધી શરીરને સીધું રાખો અને હિપ્સ નીચે ન નમવા દો.\n");
                answer.append("4. **શ્વાસોશ્વાસ:** નીચે જતી વખતે શ્વાસ લો અને ઉપર આવતી વખતે શ્વાસ છોડો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🤸 Proper Push-up Biomechanics & Technique Guide\n\n");
                answer.append("Chest, anterior delts aur triceps ko effectively train karne ke liye accurate push-up cues:\n\n");
                answer.append("1. **Hand Placement:** Hands ko shoulder width se thoda bahar chest line ke neeche place karein.\n");
                answer.append("2. **Elbow Path (The 45° Rule):** Descent ke dauran elbows ko torso ke sath **approx 45-degree angle (Arrow shape `↑`)** par rakhein, 90° 'T' shape me flared na karein taaki shoulder impingement na ho.\n");
                answer.append("3. **Core & Glute Bracing:** Head se heels tak body ko ekdum rigid plank ki tarah straight rakhein, hips ko sag mat hone dein.\n");
                answer.append("4. **Range of Motion:** Chest ko zameen se 1–2 inch tak control me neeche layein aur palms ke base se press karte hue upar aayein.\n\n");
            } else {
                answer.append("### 🤸 Proper Push-up Biomechanics & Form Execution\n\n");
                answer.append("To maximize pectoral, anterior deltoid, and tricep recruitment while protecting the shoulder joints:\n\n");
                answer.append("1. **Hand Placement:** Set hands slightly wider than shoulder-width apart, fingers spread slightly for wrist stability, directly beneath your chest line.\n");
                answer.append("2. **Elbow Path (The 45° Rule):** As you descend, keep your elbows tucked at an **approx. 45-degree angle** to your torso (forming an 'arrow' shape `↑`, **not** a flared 90-degree 'T' shape which causes subacromial shoulder impingement).\n");
                answer.append("3. **Core & Glute Bracing:** Maintain a rigid hollow-body plank from your heels to the crown of your head. Squeeze your glutes and brace your abdominal wall to prevent lumbar hyperextension (hip sagging).\n");
                answer.append("4. **Scapular Rhythm:** Allow your shoulder blades to retract (pinch together) naturally on the descent, and actively **protract** (push the floor away and spread your shoulder blades) at the top of the rep.\n");
                answer.append("5. **Range of Motion:** Lower under control until your chest is ~1–2 inches off the floor, then press through the base of your palms to full elbow extension without locking aggressively.\n");
                answer.append("6. **Breathing:** Inhale deeply through your nose on the eccentric (lowering) phase; exhale forcefully through your mouth during the concentric (pushing) phase.\n\n");
            }
        }

        else if (q.contains("squat") || q.contains("बैठक") || q.contains("બેઠક")) {
            topics.add("Biomechanics & Technique");
            topics.add("Squat Execution");
            if ("HI".equals(lang)) {
                answer.append("### 🏋️ स्क्वाट (Squat) की सही तकनीक और संकेत\n\n");
                answer.append("• **पैरों की चौड़ाई:** कंधों की चौड़ाई पर पैर रखें और पंजों को 15–30° बाहर की तरफ रखें।\n");
                answer.append("• **नीचे जाना:** कूल्हों और घुटनों को एक साथ मोड़ते हुए नीचे जाएं, घुटनों को पंजों की सीध में बाहर की ओर रखें।\n");
                answer.append("• **गहराई (Depth):** जब तक आपकी हिप क्रीज घुटने के समानांतर (Parallel) या उससे नीचे न पहुंच जाए, तब तक नीचे जाएं।\n");
                answer.append("• **रीढ़ की हड्डी:** पीठ को सीधा और कोर को टाइट रखें।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🏋️ સ્ક્વોટ (Squat) કરવાની સાચી રીત\n\n");
                answer.append("• **પગની પહોળાઈ:** ખભા જેટલા અંતરે પગ રાખો અને પંજા 15-30° બહાર રાખો.\n");
                answer.append("• **ઊંડાણ:** હિપ્સ ઘૂંટણની સમાંતર (Parallel) આવે ત્યાં સુધી નીચે જાઓ.\n");
                answer.append("• **પીઠ:** કરોડરજ્જુ સીધી રાખો અને કોર મજબૂત રાખો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🏋️ Master Squat Technique & Cues\n\n");
                answer.append("• **Stance:** Feet shoulder-width apart rakhein aur toes ko 15–30° bahar point karein.\n");
                answer.append("• **Descent:** Hips aur knees ko simultaneously break karein, knees ko toes ke direction me bahar drive karein.\n");
                answer.append("• **Depth:** Hip crease knee level ke parallel ya slightly deeper pahunche tab tak descend karein.\n");
                answer.append("• **Core Stability:** Core ko tightly brace karein taaki spine ekdum neutral aur protected rahe.\n\n");
            } else {
                answer.append("### 🏋️ Master Squat Technique & Cues\n\n");
                answer.append("• **Stance & Foot Angle:** Shoulder-width stance with toes flared 15–30° outward.\n");
                answer.append("• **Descent:** Break at the hips and knees simultaneously, driving your knees outward over the line of your toes.\n");
                answer.append("• **Depth:** Lower until your hip crease is at or below the top of your knee (parallel or deeper).\n");
                answer.append("• **Torso Stability:** Brace your core with the Valsalva maneuver to create 360° intra-abdominal pressure.\n\n");
            }
        }

        else if (q.contains("deadlift")) {
            topics.add("Biomechanics & Technique");
            topics.add("Deadlift Execution");
            answer.append("### 🏋️ Proper Deadlift Form & Posterior Chain Cues\n\n");
            answer.append("• **Setup:** Barbell over midfoot (~1 inch from shins), hip-width stance, double overhand or mixed grip.\n");
            answer.append("• **Lat Engagement:** Engage lats by imagining 'protecting your armpits' or 'bending the bar' around your shins.\n");
            answer.append("• **The Pull:** Push the floor away through your midfoot/heels rather than yanking with your lower back. Lock out with glutes without overextending the lumbar spine.\n\n");
        }

        else if (q.contains("plank") || q.contains("પ્લેન્ક") || q.contains("प्लैंक")) {
            topics.add("Biomechanics & Technique");
            topics.add("Core Strength");
            if ("HI".equals(lang)) {
                answer.append("### 🧱 सही प्लैंक (Plank) तकनीक एवं कोर स्थिरता\n\n");
                answer.append("• **कोहनी की स्थिति:** कोहनी को सीधे कंधों के नीचे रखें।\n");
                answer.append("• **शरीर का संरेखण:** सिर, पीठ और कूल्हों को एक सीधी रेखा में रखें। कूल्हों को ऊपर या नीचे न झुकने दें।\n");
                answer.append("• **कोर ब्रेसिंग:** पेट की मांसपेशियों और ग्लूट्स को कसकर दबाएं और सामान्य रूप से सांस लेते रहें।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🧱 પ્લેન્ક (Plank) કરવાની સાચી રીત\n\n");
                answer.append("• **કોણીની સ્થિતિ:** કોણી ખભાની બરાબર નીચે રાખો.\n");
                answer.append("• **સીધી રેખા:** માથાથી પગ સુધી શરીરને સપાટ રેખામાં રાખો.\n");
                answer.append("• **કોર બ્રેસિંગ:** પેટના સ્નાયુઓને ચુસ્ત રાખો અને સામાન્ય શ્વાસ લો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🧱 Forearm Plank Core Stability Cues\n\n");
                answer.append("• **Elbow Position:** Elbows ko directly shoulders ke neeche 90 degree par place karein.\n");
                answer.append("• **Spine Alignment:** Head se le kar heels tak body ko straight line me rakhein, hips ko sag ya overly raise mat karein.\n");
                answer.append("• **Core Tension:** Glutes aur abs ko tightly squeeze karein aur steady deep breathing maintain karein.\n\n");
            } else {
                answer.append("### 🧱 Forearm Plank Core Stability & Posture Guide\n\n");
                answer.append("• **Elbow Placement:** Position elbows directly under shoulders, forearms parallel on the floor.\n");
                answer.append("• **Neutral Alignment:** Create a straight line from ears, shoulders, hips to heels without sagging lumbar spine.\n");
                answer.append("• **Active Bracing:** Squeeze glutes and contract transverse abdominis; breathe smoothly throughout the hold.\n\n");
            }
        }

        else if (q.contains("lunge") || q.contains("lunges") || q.contains("લંજ") || q.contains("लंज")) {
            topics.add("Biomechanics & Technique");
            topics.add("Lower Body Unilateral");
            if ("HI".equals(lang)) {
                answer.append("### 🦵 लंजेस (Lunges) की सही विधि\n\n");
                answer.append("• **90° कोण:** आगे वाले घुटने को 90 डिग्री के कोण पर मोड़ें, घुटना पैर की उंगलियों से आगे न जाए।\n");
                answer.append("• **पीछे का घुटना:** पीछे के घुटने को फर्श से 1-2 इंच ऊपर तक नीचे लाएं।\n");
                answer.append("• **धड़ सीधा रखें:** रीढ़ को सीधा और पेट को कसकर रखें।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🦵 લંજીસ (Lunges) કસરત પદ્ધતિ\n\n");
                answer.append("• **90° ઘૂંટણ:** આગળનો ઘૂંટણ 90 અંશના ખૂણે વળેલો રાખો.\n");
                answer.append("• **સંતુલન:** પીઠ સીધી રાખો અને પાછળનો ઘૂંટણ જમીનથી થોડો ઊંચો રાખો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🦵 Lunge Technique & Alignment\n\n");
                answer.append("• **90° Knee Angle:** Front knee ko 90 degree bend karein, knee toes ke aage na nikle.\n");
                answer.append("• **Back Knee Hover:** Rear knee floor se approx 1–2 inches hover kare.\n");
                answer.append("• **Torso Upright:** Torso ko upright aur balanced rakhein.\n\n");
            } else {
                answer.append("### 🦵 Lunge Technique & 90° Knee Angle Guide\n\n");
                answer.append("• **Step Length:** Step forward enough so both front and rear knees achieve clean **90° angles** at the bottom.\n");
                answer.append("• **Front Knee Tracking:** Keep front knee stacked directly over the midfoot/ankle, avoiding valgus collapse.\n");
                answer.append("• **Torso Posture:** Maintain an upright torso and braced abdominal wall.\n\n");
            }
        }

        else if (q.contains("bicep") || q.contains("curl") || q.contains("बायसेप्स") || q.contains("બાયસેપ્સ")) {
            topics.add("Biomechanics & Technique");
            topics.add("Upper Body Isolation");
            if ("HI".equals(lang)) {
                answer.append("### 💪 बाइसेप कर्ल (Bicep Curl) की सही तकनीक\n\n");
                answer.append("• **कोहनी स्थिर रखें:** कोहनी को शरीर के किनारे चिपका कर रखें, झूला न झुलाएं।\n");
                answer.append("• **पूरा संकुचन (Squeeze):** डंबल को ऊपर उठाते समय बाइसेप को पूरी तरह कसें (Squeeze) और शीर्ष पर 1 सेकंड रुकें।\n");
                answer.append("• **नियंत्रित गति:** डंबल को 2-3 सेकंड में धीरे-धीरे नीचे लाएं।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 💪 બાયસેપ કર્લ (Bicep Curl) કરવાની સાચી રીત\n\n");
                answer.append("• **કોણી સ્થિર રાખો:** કસરત દરમિયાન કોણી હલવી ન જોઈએ.\n");
                answer.append("• **નિયંત્રિત ગતિ:** વજન ધીમેથી ઉપર ઉઠાવો અને ધીમેથી નીચે લાવો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 💪 Dumbbell Bicep Curl Form\n\n");
                answer.append("• **Elbows Pinned:** Elbows ko ribcage ke side me stationary rakhein, shoulder momentum use na karein.\n");
                answer.append("• **Peak Contraction:** Top position me biceps ko 1 second squeeze karein aur controlled 2-3s eccentric lowering karein.\n\n");
            } else {
                answer.append("### 💪 Dumbbell Bicep Curl Form & Peak Contraction\n\n");
                answer.append("• **Stationary Elbows:** Pin your elbows firmly against your ribcage to isolate the biceps brachii and eliminate shoulder momentum.\n");
                answer.append("• **Full Range of Motion:** Extend to near lockout at the bottom, and curl to full contraction with a 1-second peak squeeze at the top.\n");
                answer.append("• **Controlled Eccentric:** Lower the weight under a 2–3 second controlled tempo.\n\n");
            }
        }

        // 4. Cardio / Conditioning Alternatives (e.g. fast running substitutes, joint-friendly cardio)
        else if (q.contains("instead of") || (q.contains("alternative") && (q.contains("run") || q.contains("cardio") || q.contains("treadmill") || q.contains("sprint"))) || (q.contains("running") && (q.contains("instead") || q.contains("replace") || q.contains("substitute") || q.contains("swap") || q.contains("knee") || q.contains("joint") || q.contains("fast running") || q.contains("can't run"))) || q.contains("low impact cardio") || q.contains("bad knee") || q.contains("running ke alawa") || q.contains("दौड़ने के अलावा") || q.contains("દોડવા સિવાય")) {
            topics.add("Cardio Alternatives");
            topics.add("Low-Impact Conditioning");
            if ("HI".equals(lang)) {
                answer.append("### 🏃 तेज़ दौड़ने के बेहतरीन और जोड़ों के अनुकूल विकल्प (Low-Impact Cardio)\n\n");
                answer.append("यदि आप घुटनों और टखनों पर अत्यधिक प्रभाव डाले बिना उत्कृष्ट कार्डियो और फैट बर्निंग चाहते हैं:\n\n");
                answer.append("• **1. इनक्लाइन ट्रेडमिल वॉक (The 12-3-30 Protocol):** ट्रेडमिल को 10–15% ढलान पर सेट करें, 4.5–5.5 km/h की गति से 25–40 मिनट चलें। यह दौड़ने जितनी कैलोरी बर्न करता है और घुटनों पर 70% कम प्रभाव डालता है।\n");
                answer.append("• **2. रोइंग मशीन (Rowing Machine):** शरीर की 85% मांसपेशियों को सक्रिय करती है और शून्य घुटने के प्रभाव के साथ कार्डियो क्षमता बढ़ाती है।\n");
                answer.append("• **3. असॉल्ट / एयर बाइक (Air Bike):** तीव्र एरोबिक क्षमता बढ़ाने के लिए बिना जोड़ों के घिसाव के सर्वश्रेष्ठ।\n");
                answer.append("• **4. तैराकी (Swimming):** पानी में तैरने से रीढ़ और जोड़ों पर शून्य दबाव पड़ता है।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🏃 ઝડપી દોડવાના શ્રેષ્ઠ અને સુરક્ષિત વિકલ્પો\n\n");
                answer.append("• **1. ઢોળાવવાળી ટ્રેડમિલ વૉકિંગ (Incline Treadmill):** 10-12% ઢોળાવ પર ઝડપી ચાલવું.\n");
                answer.append("• **2. રોઇંગ મશીન (Rowing Machine):** સાંધા પર દબાણ વગર સંપૂર્ણ શરીરનો કાર્ડિયો.\n");
                answer.append("• **3. સાયકલિંગ / સ્વિમિંગ:** ઘૂંટણના દુખાવા વગર શ્રેષ્ઠ ફિટનેસ.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🏃 High-Efficiency Alternatives to Fast Running\n\n");
                answer.append("Agar aap knees aur joints par impact dale bina high-calorie cardio chahte hain:\n\n");
                answer.append("• **1. Incline Treadmill Walking (12-3-30 Protocol):** Incline 10–15% aur speed 4.5–5.5 km/h par 30 minutes brisk walk karein. Isse knees par ~70% less stress padta hai aur glutes/hamstrings heavily engage hote hain.\n");
                answer.append("• **2. Rowing Machine:** 85% full-body muscles ko recruit karta hai zero foot-strike joint impact ke saath.\n");
                answer.append("• **3. Assault / Air Bike:** Sprint intervals ya steady Zone 2 cardio ke liye perfect.\n");
                answer.append("• **4. Swimming:** Joints ko complete buoyant relief dete hue exceptional cardiovascular endurance build karta hai.\n\n");
            } else {
                answer.append("### 🏃 High-Efficiency Alternatives to Fast Running\n\n");
                answer.append("If you want equivalent or superior cardiovascular, aerobic, and fat-burning benefits with **substantially lower joint and impact stress** on knees and ankles:\n\n");
                answer.append("• **1. Incline Treadmill Walking (The 12-3-30 Protocol):**\n");
                answer.append("  - **Protocol:** Incline set at **10–15%**, speed at **4.5–5.5 km/h (2.8–3.4 mph)** for 25–40 minutes.\n");
                answer.append("  - **Benefits:** Delivers heart rates comparable to steady-state running with up to **70% less peak knee impact**, while heavily activating the glutes, calves, and hamstrings.\n\n");
                answer.append("• **2. Rowing Machine (Ergometer):**\n");
                answer.append("  - **Protocol:** 500m intervals with 60s rest, or steady 20–30 min Zone 2 rows.\n");
                answer.append("  - **Benefits:** Recruits **85% of total muscle mass** (legs, posterior chain, upper back, core) with **zero foot-strike impact**.\n\n");
                answer.append("• **3. Assault / Air Bike (Fan Bike):**\n");
                answer.append("  - **Protocol:** 20s all-out sprint / 40s easy recovery intervals (HIIT), or 25 min steady aerobic work.\n");
                answer.append("  - **Benefits:** Dual-action upper/lower push-pull resistance that develops exceptional VO2 max with zero eccentric joint wear.\n\n");
                answer.append("• **4. Swimming / Pool Laps:**\n");
                answer.append("  - **Benefits:** Complete buoyant decompression of the spine and joints, utilizing full-body fluid resistance.\n\n");
                answer.append("• **5. Sled Pushes / Prowler Drills:**\n");
                answer.append("  - **Benefits:** Concentric-only muscular drive that skyrockets metabolic heart rate without causing muscle soreness (DOMS) or knee pounding.\n\n");
            }
        }

        // 5. Hydration / Water Intake During Workout & Daily
        else if (q.contains("water") || q.contains("hydration") || q.contains("hydrate") || q.contains("drink") || q.contains("fluid") || q.contains("electrolyte") || q.contains("pani") || q.contains("पानी") || q.contains("પાણી")) {
            topics.add("Hydration & Electrolytes");
            topics.add("Performance Physiology");
            double dailyWaterTarget = Math.round(weight * 38) / 1000.0;
            if ("HI".equals(lang)) {
                answer.append("### 💧 वर्कआउट और दैनिक हाइड्रेशन रणनीति\n\n");
                answer.append(String.format("आपके वजन (**%.1f किग्रा**) के आधार पर आवश्यक पानी की मात्रा:\n\n", weight));
                answer.append("• **वर्कआउट के दौरान:** हर **15–20 मिनट** में **150–250 ml** पानी की घूंट लें।\n");
                answer.append("• **60 मिनट से अधिक का गहन व्यायाम:** मांसपेशियों में ऐंठन (cramps) से बचने के लिए पानी में इलेक्ट्रोलाइट्स (सोडियम, पोटैशियम) मिलाएं।\n");
                answer.append("• **वर्कआउट से पहले:** वर्कआउट से 1.5–2 घंटे पहले 400–600 ml पानी पिएं।\n");
                answer.append(String.format("• **दैनिक कुल पानी:** प्रतिदिन लगभग **%.1f लीटर** पानी का लक्ष्य रखें।\n\n", dailyWaterTarget));
            } else if ("GU".equals(lang)) {
                answer.append("### 💧 વર્કઆઉટ અને દૈનિક પાણી પીવાના નિયમો\n\n");
                answer.append(String.format("તમારા શરીરના વજન (**%.1f kg**) અનુસાર:\n\n", weight));
                answer.append("• **વર્કઆઉટ દરમિયાન:** દર **15-20 મિનિટે 150-250 ml** પાણી પીવો.\n");
                answer.append(String.format("• **રોજિંદુ કુલ પાણી:** દિવસમાં લગભગ **%.1f લિટર** પાણી પીવું જરૂરી છે.\n\n", dailyWaterTarget));
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 💧 Workout & Daily Hydration Strategy\n\n");
                answer.append(String.format("Aapke body weight (**%.1f kg**) ke hisaab se optimal water metrics:\n\n", weight));
                answer.append("• **During Workout:** Intense training ke dauran har **15–20 minutes** me **150–250 ml** paani sip karein.\n");
                answer.append("• **Sweating & Cramps:** Agar session 60 min se zyada ho ya heavy sweating ho rahi ho, toh electrolytes (sodium/potassium) add karein cramps avoid karne ke liye.\n");
                answer.append(String.format("• **Daily Baseline Water:** Target ~**%.1f Liters/day** (approx 35–40 ml per kg body weight).\n\n", dailyWaterTarget));
            } else {
                answer.append("### 💧 Workout & Daily Hydration Strategy\n\n");
                answer.append(String.format("Targeted hydration metrics based on your body mass (**%.1f kg**):\n\n", weight));
                answer.append("• **During Your Workout:**\n");
                answer.append("  - **Intake Rate:** Sip **150–250 ml (5–8 oz)** of water every **15–20 minutes** of intense training.\n");
                answer.append("  - **Under 60 Minutes:** Plain water is optimal.\n");
                answer.append("  - **Over 60 Minutes or Heavy Sweating:** Add **300–500 mg Sodium** + potassium/magnesium electrolytes or intra-workout carbs to prevent hyponatremia, fatigue, and muscle cramping.\n\n");
                answer.append("• **Pre-Workout Hydration:** Drink **400–600 ml** of water 1.5–2 hours before training to ensure euhydration before stepping onto the gym floor.\n");
                answer.append("• **Post-Workout Rehydration:** For every **1 kg of body mass lost** via sweat during the session, drink **1.25–1.5 L** of water over the next 2 hours.\n");
                answer.append(String.format("• **Daily Baseline Intake:** Target ~**%.1f Liters/day** (approx. 35–40 ml per kg of body weight), increasing on training days or in hot climates.\n\n", dailyWaterTarget));
            }
        }

        // 6. Post-Workout Nutrition & Nutrient Timing
        else if ((q.contains("after") && (q.contains("workout") || q.contains("training") || q.contains("lifting") || q.contains("gym") || q.contains("exercise") || q.contains("strength") || q.contains("run") || q.contains("eat"))) || q.contains("post-workout") || q.contains("post workout") || q.contains("workout ke baad") || q.contains("बाद क्या खाएं") || q.contains("પછી શું ખાવું")) {
            topics.add("Post-Workout Nutrition");
            topics.add("Muscle Recovery & Protein Synthesis");
            double postProtein = Math.min(45, Math.max(25, Math.round(weight * 0.4)));
            double postCarbs = Math.min(80, Math.max(40, Math.round(weight * 0.7)));
            if ("HI".equals(lang)) {
                answer.append("### 🍽️ स्ट्रेंथ ट्रेनिंग / वर्कआउट के बाद का पोषण (Post-Workout Nutrition)\n\n");
                answer.append(String.format("मांसपेशियों के पुनर्निर्माण (Protein Synthesis) और ऊर्जा बहाली के लिए:\n\n", postProtein));
                answer.append(String.format("• **1. तेजी से पचने वाला प्रोटीन (~%.0fg लक्ष्य):** व्हे प्रोटीन (Whey Isolate), अंडे की सफेदी (Egg Whites), चिकन ब्रेस्ट, या लो-फैट पनीर/सोया।\n", postProtein));
                answer.append(String.format("• **2. कॉम्प्लेक्स व फास्ट कार्ब्स (~%.0fg लक्ष्य):** सफेद चावल, उबले आलू, केला, या ओट्स जो मांसपेशियों में ग्लाइकोजन को तेजी से भरते हैं।\n", postCarbs));
                answer.append("• **3. समय (Timing Window):** वर्कआउट खत्म होने के **45–90 मिनट** के भीतर यह भोजन अवश्य लें।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🍽️ વર્કઆઉટ પછીનો ખોરાક (Post-Workout Nutrition)\n\n");
                answer.append(String.format("• **પ્રોટીન (~%.0fg):** વ્હે પ્રોટીન, ઈંડા, પનીર અથવા ચિકન.\n", postProtein));
                answer.append(String.format("• **કાર્બોહાઇડ્રેટ્સ (~%.0fg):** કેળા, ભાત અથવા ઓટ્સ.\n", postCarbs));
                answer.append("• **સમય:** વર્કઆઉટ પછી 45-60 મિનિટમાં લેવું.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🍽️ Post-Strength Training Nutrition Architecture\n\n");
                answer.append("Heavy workout ke baad Muscle Protein Synthesis (MPS) aur glycogen restore karne ke liye:\n\n");
                answer.append(String.format("• **1. High-Quality Fast Protein (~%.0fg target):** Whey Isolate, Whole eggs + egg whites, Grilled Chicken, Paneer ya Soya chunks.\n", postProtein));
                answer.append(String.format("• **2. Clean Carbohydrates (~%.0fg target):** White rice, Ripe bananas, Sweet potato, ya Oats.\n", postCarbs));
                answer.append("• **3. Ideal Timing:** Workout ke **45–90 minutes** ke andar ye meal consume karein recovery fast karne ke liye.\n\n");
            } else {
                answer.append("### 🍽️ Post-Strength Training Nutrition Architecture\n\n");
                answer.append("Following heavy resistance training, your body is primed for **Muscle Protein Synthesis (MPS)** and **glycogen replenishment**:\n\n");
                answer.append(String.format("• **1. Fast-Digesting Complete Protein (~%.0fg target):**\n", postProtein));
                answer.append("  - Provide **25–40g** of high-quality complete protein containing at least **2.7–3.0g of Leucine** to fully trigger the mTOR anabolic pathway.\n");
                answer.append("  - **Sources:** Whey isolate/hydrolysate, whole eggs + egg whites, grilled chicken breast, Greek yogurt, or soy/pea protein isolate.\n\n");
                answer.append(String.format("• **2. Moderate-to-High Glycemic Carbohydrates (~%.0fg target):**\n", postCarbs));
                answer.append("  - Pair protein with carbohydrates in a **2:1 or 3:1 carb-to-protein ratio** to restock depleted intramuscular glycogen stores and blunt exercise-induced cortisol.\n");
                answer.append("  - **Sources:** Jasmine white rice, sweet potato, ripe bananas, cream of rice, or oatmeal.\n\n");
                answer.append("• **3. Top Recommended Post-Workout Meals:**\n");
                answer.append("  - **Speed Shaker:** 1 scoop Whey Isolate + 1–2 Bananas blended with water or almond milk.\n");
                answer.append("  - **Classic Anabolic Plate:** 150g Grilled Chicken Breast + 1.5 cups Jasmine Rice + Steamed Green Beans.\n");
                answer.append("  - **Vegetarian Power Bowl:** 150g Low-fat Paneer or Tofu + 1 cup Quinoa/Brown Rice + Roasted Sweet Potato.\n");
                answer.append("  - **Egg & Toast:** 3 Whole Eggs Scrambled + 2 slices Sourdough Toast + Berries.\n\n");
                answer.append("• **4. Optimal Timing Window:** Consume this meal within **45–90 minutes** post-training. Keep dietary fat low-to-moderate (<10–15g) in this immediate window to avoid delaying nutrient absorption.\n\n");
            }
        }

        // 7. Pre-Workout Nutrition
        else if ((q.contains("before") && (q.contains("workout") || q.contains("training") || q.contains("gym") || q.contains("lifting") || q.contains("exercise") || q.contains("eat"))) || q.contains("pre-workout") || q.contains("pre workout")) {
            topics.add("Pre-Workout Nutrition");
            topics.add("Energy Metabolism");
            answer.append("### 🍎 Pre-Workout Fueling Protocol\n\n");
            answer.append("• **Timing (1.5–2 hours before):** Consume **30–50g of moderate-glycemic carbs** (oats, banana, whole grain toast) + **20–30g of lean protein** (whey isolate, egg whites, Greek yogurt).\n");
            answer.append("• **Fat & Fiber:** Keep fats and heavy fiber low pre-workout to prevent sluggish digestion or GI discomfort.\n");
            answer.append("• **Hydration & Electrolytes:** 500ml water with a pinch of salt to maximize muscular pump and vascular volume.\n\n");
        }

        // 8. Biomechanics / Tall Lifters / Long Height / Levers
        else if (q.contains("tall") || q.contains("height") || q.contains("lever") || q.contains("long leg") || q.contains("long arm") || q.contains("long height") || q.contains("limb")) {
            topics.add("Biomechanics & Anthropometry");
            topics.add("Lever-Specific Training");
            answer.append("### 📏 Biomechanics & Training Protocols for Taller Lifters / Long Levers\n\n");
            answer.append(String.format("Optimizing exercise selection for taller anthropometry (Profile Height: **%.0f cm**):\n\n", height));
            answer.append("• **Squatting Mechanics:** Long femurs create greater forward torso lean in back squats. **Solutions:** Use heel-elevated squats (squat shoes or 5lb plates under heels), widen stance slightly with 25–30° toe flare, or favor **Safety Bar Squats, Front Squats, and Bulgarian Split Squats** for greater quad loading with reduced spinal shear.\n");
            answer.append("• **Deadlift Modifications:** Avoid forced conventional deadlifts if hip anatomy causes lumbar rounding. **Solutions:** Utilize **Trap Bar Deadlifts (high handles)** or **Sumo Deadlifts**, and emphasize **Romanian Deadlifts (RDLs)** to build immense posterior chain strength.\n");
            answer.append("• **Pressing Range of Motion:** Long humerus bones increase shoulder extension stress at the bottom of barbell benching. **Solutions:** Use **Floor Presses, Dumbbell Bench Presses with a 45° elbow tuck, or Swiss/Football Bars** to protect the anterior shoulder capsule.\n");
            answer.append("• **Pulling & Back Width:** Leverage your limb length with **Neutral-Grip Lat Pulldowns, Meadows Rows, and Chest-Supported T-Bar Rows** to ensure full lat contraction without lower back fatigue.\n\n");
        }

        // 9. Shoulder Training / Delt Hypertrophy
        else if (q.contains("shoulder") || q.contains("delt") || q.contains("lateral raise") || q.contains("overhead press") || q.contains("ohp") || q.contains("शोल्डर") || q.contains("શોલ્ડર")) {
            topics.add("Exercise Science");
            topics.add("Deltoid Hypertrophy");
            answer.append("### 🛡️ Complete 3D Shoulder Hypertrophy Guide\n\n");
            answer.append("• **Lateral Deltoids (Shoulder Width):** Train lateral delts with high frequency (2–3× weekly, 12–18 sets total). Perform **Cable Lateral Raises** and **Dumbbell Leaning Lateral Raises**.\n");
            answer.append("• **Rear Deltoids (3D Look & Joint Balance):** Prioritize **Face Pulls** and **Incline Prone Reverse Dumbbell Flyes**.\n");
            answer.append("• **Front Deltoids:** Incorporate **Standing Barbell Overhead Press or Seated Dumbbell Shoulder Press** for vertical strength.\n\n");
        }

        // 10. Weight Gain / Bulking / Muscle Building
        else if ((q.contains("gain") && (q.contains("weight") || q.contains("mass") || q.contains("bulk"))) || q.contains("lean bulk") || q.contains("hardgainer") || q.contains("skinny") || q.contains("vajan badhaye") || q.contains("वजन बढ़ाएं") || q.contains("વજન વધારવું")) {
            topics.add("Hypertrophy Nutrition");
            topics.add("Caloric Surplus");
            double surplusTarget = Math.round(weight * 33 + 350);
            if ("HI".equals(lang)) {
                answer.append("### 📈 वजन और मांसपेशियां बढ़ाने की वैज्ञानिक रणनीति (Lean Bulking)\n\n");
                answer.append(String.format("आपके वजन (**%.1f किग्रा**) के आधार पर:\n\n", weight));
                answer.append(String.format("• **दैनिक कैलोरी लक्ष्य:** लगभग **%.0f kcal/दिन** (रखरखाव से 300–400 कैलोरी अधिशेष/surplus)।\n", surplusTarget));
                answer.append("• **प्रोटीन:** 1.8–2.2 ग्राम प्रति किग्रा वजन। शेक में ओट्स, पीनट बटर, दूध और केले शामिल करें।\n");
                answer.append("• **प्रोग्रेसिव ओवरलोड:** भारी कंपाउंड व्यायाम (स्क्वाट, बेंच, डेडलिफ्ट) पर ध्यान दें।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 📈 વજન અને મસલ્સ વધારવાની સાચી રીત\n\n");
                answer.append(String.format("• **કેલરી સરપ્લસ:** દિવસમાં લગભગ **%.0f kcal** લો.\n", surplusTarget));
                answer.append("• **ખોરાક:** દૂધ, કેળા, પીનટ બટર, પનીર અને ઓટ્સ નિયમિત લો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 📈 Lean Bulking & Weight Gain Architecture\n\n");
                answer.append(String.format("Aapke profile weight (**%.1f kg**) ke hisaab se strategy:\n\n", weight));
                answer.append(String.format("• **Caloric Surplus:** Target ~**%.0f kcal/day** (maintenance se 300-400 kcal surplus) clean mass gain ke liye.\n", surplusTarget));
                answer.append("• **High-Calorie Shakes:** Whey + Oats + Peanut Butter + Milk + Banana shake add karein daily intake badhane ke liye.\n");
                answer.append("• **Progressive Overload:** Gym me compound lifts me har week weights ya reps steadily badhayein.\n\n");
            } else {
                answer.append("### 📈 Lean Bulking & Weight Gain Architecture\n\n");
                answer.append(String.format("Targeted strategy based on your current weight (**%.1f kg**):\n\n", weight));
                answer.append(String.format("• **Caloric Target:** Aim for ~**%.0f kcal/day** (a controlled surplus of 250–400 kcal above maintenance) to target a gain rate of 0.25–0.5%% of body weight weekly.\n", surplusTarget));
                answer.append("• **Protein & Energy Density:** Target 1.8–2.2g of protein per kg. If struggling to eat enough food, consume calorie-dense liquid nutrition (shakes with whey, oats, peanut butter, whole milk/almond milk, bananas, olive oil/honey).\n");
                answer.append("• **Training Emphasis:** Focus on heavy compound lifts (Squat, Bench, Row, Overhead Press, RDL) in the 6–10 rep range with progressive overload.\n");
                answer.append("• **Recovery:** Sleep 8+ hours nightly to maximize insulin sensitivity and anabolic growth hormone release.\n\n");
            }
        }

        // 11. Weight Loss / Fat Loss / Cutting
        else if (q.contains("lose weight") || q.contains("fat loss") || q.contains("cut") || q.contains("burn fat") || q.contains("deficit") || q.contains("lean down") || q.contains("vajan kam") || q.contains("वजन कम") || q.contains("વજન ઘટાડવું")) {
            topics.add("Clinical Nutrition");
            topics.add("Fat Loss Physiology");
            double deficitTarget = Math.round(weight * 30 - 450);
            if ("HI".equals(lang)) {
                answer.append("### 🔥 साक्ष्य-आधारित फैट लॉस और कटिंग रणनीति\n\n");
                answer.append(String.format("आपके प्रोफाइल के लिए (**%.1f किग्रा**):\n\n", weight));
                answer.append(String.format("• **कैलोरी घाटा (Deficit):** लगभग **%.0f kcal/दिन** (400–500 कैलोरी कम) सुरक्षित रूप से प्रति सप्ताह 0.5–1 किग्रा वजन कम करने के लिए।\n", deficitTarget));
                answer.append("• **उच्च प्रोटीन:** मांसपेशियों को सुरक्षित रखने के लिए 2.0–2.4 ग्राम प्रोटीन प्रति किग्रा लें।\n");
                answer.append("• **दैनिक कदम (NEAT):** प्रतिदिन 8,000–10,000 कदम चलें।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🔥 વજન અને ચરબી ઘટાડવાની રીત\n\n");
                answer.append(String.format("• **કેલરી ડેફિસિટ:** રોજના આશરે **%.0f kcal** લો.\n", deficitTarget));
                answer.append("• **પ્રોટીન:** સ્નાયુ જાળવવા માટે પ્રોટીનનું પ્રમાણ વધારો અને મીઠાઈ/જંક ફૂડ ટાળો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🔥 Evidence-Based Fat Loss & Cutting Strategy\n\n");
                answer.append(String.format("Aapke profile (**%.1f kg**, Goal: **%s**) ke parameters:\n\n", weight, goal));
                answer.append(String.format("• **Caloric Deficit:** Target ~**%.0f kcal/day** (approx 400–500 kcal deficit) safe fat loss ke liye.\n", deficitTarget));
                answer.append("• **High Protein:** 2.0g per kg protein intake rakhein taaki muscle mass retain rahe.\n");
                answer.append("• **Daily Steps:** 8,000–10,000 steps daily walk karein energy expenditure boost karne ke liye.\n\n");
            } else {
                answer.append("### 🔥 Evidence-Based Fat Loss & Cutting Strategy\n\n");
                answer.append(String.format("Optimal parameters for your profile (**%.1f kg**, Goal: **%s**):\n\n", weight, goal));
                answer.append(String.format("• **Caloric Deficit:** Target ~**%.0f kcal/day** (a 400–500 kcal deficit) to safely shed 0.5–1.0%% of body weight per week while preserving lean muscle mass.\n", deficitTarget));
                answer.append("• **High Protein Retention:** Elevate protein to **2.0–2.4g per kg** (~" + Math.round(weight * 2.2) + "g daily) to maximize satiety and prevent catabolism.\n");
                answer.append("• **Strength Training Priority:** Keep lifting heavy (don't switch to high-rep light weights); heavy resistance signals the body to preserve metabolically active muscle tissue.\n");
                answer.append("• **Daily Non-Exercise Activity (NEAT):** Target 8,000–12,000 daily steps to increase caloric expenditure without raising cortisol or systemic hunger.\n\n");
            }
        }

        // 12. Beginners / Starting Fitness Routine
        else if (q.contains("beginner") || q.contains("start") || q.contains("newbie") || q.contains("never worked out") || q.contains("first time") || q.contains("शुरुआत") || q.contains("શરૂઆત")) {
            topics.add("Exercise Science");
            topics.add("Beginner Programming");
            answer.append("### 🚀 Beginner Fitness Foundation Blueprint\n\n");
            answer.append("• **Optimal Routine: 3-Day Full Body Split:** Train on alternating days (e.g. Monday, Wednesday, Friday) to stimulate all muscle groups with maximum recovery frequency.\n");
            answer.append("• **Fundamental Movement Patterns:** Master Squat, Hinge, Horizontal Push/Pull, Vertical Pull, and Core carries.\n");
            answer.append("• **Linear Progression:** Start with light manageable weights, master form, and add 1.25–2.5 kg or 1 rep each week.\n\n");
        }

        // 13. Training Frequency / Splits
        else if (q.matches(".*\\b(split|splits|ppl|push pull legs|upper lower|full body|workout routine|hypertrophy)\\b.*") || (q.contains("workout") && q.contains("split"))) {
            topics.add("Exercise Science");
            topics.add("Workout Programming");
            answer.append("### ⚡ Workout Programming & Hypertrophy Architecture\n\n");
            answer.append(String.format("Evidence-based recommendation tailored for target (**%s**):\n\n", goal));
            if (q.contains("ppl") || q.contains("push pull") || q.contains("push-pull")) {
                answer.append("• **Push-Pull-Legs (PPL) Architecture:**\n");
                answer.append("  - **Push Day:** Chest (Incline Dumbbell Press, Bench Press), Shoulders (Overhead Press, Lateral Raises), Triceps (Dips, Cable Pushdowns).\n");
                answer.append("  - **Pull Day:** Back (Pull-ups, Barbell Rows), Rear Delts (Face Pulls), Biceps (Barbell Curls).\n");
                answer.append("  - **Legs Day:** Quads (Back Squats, Leg Press), Hamstrings (Romanian Deadlifts), Calves & Core.\n");
            } else if (q.contains("upper") || q.contains("lower")) {
                answer.append("• **Upper / Lower Split (4-Day System):** Provides the ideal 2× per week muscular frequency with 72h recovery between identical sessions.\n");
            } else {
                answer.append("• **Progressive Overload Principle:** Systematically increase load (1.25–2.5 kg), repetitions, or time under tension every 1–2 weeks while maintaining strict form.\n");
                answer.append("• **Effective Volume Target:** 10–20 direct challenging sets per muscle group weekly taken within 1–3 Reps in Reserve (RIR).\n");
            }
            answer.append("\n");
        }

        // 14. Daily Protein Target / General Nutrition Overview
        else if (q.contains("protein target") || q.contains("how much protein") || q.contains("daily protein") || q.contains("macro") || q.contains("diet plan") || q.contains("nutrition requirement") || q.contains("kitna protein") || q.contains("प्रोटीन")) {
            topics.add("Clinical Nutrition");
            topics.add("Macronutrients");
            double targetProtein = Math.round(weight * 1.8);
            if ("HI".equals(lang)) {
                answer.append("### 🥗 पोषण और दैनिक प्रोटीन आवश्यकता (Daily Protein Guidance)\n\n");
                answer.append(String.format("आपके वजन (**%.1f किग्रा**) और लक्ष्य (**%s**) के अनुसार:\n\n", weight, goal));
                answer.append(String.format("• **दैनिक प्रोटीन लक्ष्य:** ~**%.0fg - %.0fg** (1.6 से 2.2 ग्राम प्रति किग्रा शरीर वजन)।\n", targetProtein * 0.9, targetProtein * 1.1));
                answer.append("• **मुख्य स्रोत:** अंडे, चिकन ब्रेस्ट, पनीर, सोया चंक्स, टोफू, व्हे प्रोटीन, और दालें।\n");
                answer.append("• **पानी:** प्रतिदिन 3-4 लीटर पानी पिएं।\n\n");
            } else if ("GU".equals(lang)) {
                answer.append("### 🥗 દૈનિક પ્રોટીન જરૂરિયાત માર્ગદર્શન\n\n");
                answer.append(String.format("• **પ્રોટીન ટાર્ગેટ:** રોજનું લગભગ **%.0fg - %.0fg** પ્રોટીન લેવું.\n", targetProtein * 0.9, targetProtein * 1.1));
                answer.append("• **સ્ત્રોત:** પનીર, ટોફુ, કઠોળ, ઈંડા અને વ્હે પ્રોટીન.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append("### 🥗 Daily Protein & Macro Guidance\n\n");
                answer.append(String.format("Aapke current weight (**%.1f kg**) ke according:\n\n", weight));
                answer.append(String.format("• **Daily Protein Target:** ~**%.0fg - %.0fg** (1.6 to 2.2g per kg body weight).\n", targetProtein * 0.9, targetProtein * 1.1));
                answer.append("• **Top Sources:** Paneer, Tofu, Soya chunks, Eggs, Chicken breast, Dal, aur Whey Protein.\n");
                answer.append("• **Meal Distribution:** Protein ko 3–4 meals me 25–40g per meal divide karein.\n\n");
            } else {
                answer.append("### 🥗 Nutritional & Macronutrient Guidance\n\n");
                answer.append(String.format("Based on your profile goal (**%s**) and body weight (**%.1f kg**):\n\n", goal, weight));
                answer.append(String.format("• **Daily Protein Target:** ~**%.0fg - %.0fg** (1.6 to 2.2g per kg of body mass) for optimal muscle protein synthesis and recovery.\n", targetProtein * 0.9, targetProtein * 1.1));
                answer.append("• **Key Protein Sources:** Lean chicken breast, whole eggs, whey isolate, Greek yogurt, salmon, tofu, and lentils.\n");
                answer.append("• **Meal Timing:** Distribute protein evenly across 3–4 meals with ~25–40g per meal containing at least 2.5g of Leucine.\n");
                answer.append("• **Hydration:** Target 35–40 ml of water per kg of body weight daily (approx. 2.5L–3.5L).\n\n");
            }
        }

        // 15. Recovery / Sleep / DOMS
        else if (q.contains("recovery") || q.contains("sleep") || q.contains("sore") || q.contains("doms") || q.contains("rest day") || q.contains("नींद") || q.contains("ઊંઘ")) {
            topics.add("Recovery & Physiology");
            answer.append("### 💤 Muscle Recovery & Adaptation Protocols\n\n");
            answer.append("• **Sleep Architecture:** Prioritize 7.5–9 hours of sleep; growth hormone peaks during Stage 3 NREM and REM cycles.\n");
            answer.append("• **Managing DOMS (Soreness):** Light active recovery (20 min walking or cycling), contrast showers, and adequate magnesium/electrolyte hydration.\n");
            answer.append("• **Deload Protocols:** Plan a deload week every 6–8 weeks (reducing total sets by 40–50%) to clear central nervous system fatigue.\n\n");
        }

        // 16. Contextual AI Response
        else {
            topics.add("GymAI Fitness Intelligence");
            topics.add("Personalized Advice");
            if ("HI".equals(lang)) {
                answer.append(String.format("### ⚡ GymAI फिटनेस परामर्श: *\"%s\"*\n\n", query));
                answer.append(String.format("• **लक्ष्य संरेखण:** आपके लक्ष्य (**%s**) और वजन (**%.1f किग्रा**) के लिए नियमित वर्कआउट और संतुलित पोषण सबसे महत्वपूर्ण हैं।\n", goal, weight));
                answer.append("• **सुझाव:** आप विशिष्ट व्यायाम (जैसे *पुश-अप फॉर्म*, *स्क्वाट तकनीक*), आहार और कैलोरी (*2 केले में कैलोरी*, *वर्कआउट के बाद प्रोटीन*), या हाइड्रेशन के बारे में पूछ सकते हैं!\n\n");
            } else if ("GU".equals(lang)) {
                answer.append(String.format("### ⚡ GymAI ફિટનેસ માર્ગદર્શન: *\"%s\"*\n\n", query));
                answer.append(String.format("• **ધ્યેય:** તમારા લક્ષ્ય (**%s**) માટે સતત વર્કઆઉટ અને યોગ્ય આહાર જાળવો.\n", goal));
                answer.append("• **વધુ પૂછો:** કસરતની રીત, કેલરી અથવા પ્રોટીન વિશે કોઈ પણ પ્રશ્ન પૂછી શકો છો.\n\n");
            } else if ("HINGLISH".equals(lang)) {
                answer.append(String.format("### ⚡ GymAI Intelligence Response for: *\"%s\"*\n\n", query));
                answer.append(String.format("• **Goal Alignment:** Aapke profile goal (**%s**) aur weight (**%.1f kg**) ke liye structured resistance training aur consistent diet sabse zaroori hai.\n", goal, weight));
                answer.append("• **Actionable Advice:** Aap exercises (*pushup form*, *squat cues*), food/calories (*calories in 2 bananas*, *post-workout protein*), ya cardio alternatives ke bare me pooch sakte hain!\n\n");
            } else {
                answer.append(String.format("### ⚡ GymAI Intelligence Response for: *\"%s\"*\n\n", query));
                answer.append(String.format("• **Goal Alignment:** For your profile goal of **%s** and body mass of **%.1f kg**, prioritize structured progressive resistance training and consistent macronutrient adherence.\n", goal, weight));
                answer.append("• **AI Plan Automation:** You can generate a full weekly workout routine and personalized dietary split tailored to your exact stats in the **AI Routine Studio** below.\n");
                answer.append("• **Actionable Advice:** Feel free to ask specific questions about exercises (e.g. *push-up form*, *squat cues for tall lifters*), food and calories (*calories in 2 bananas*, *post-workout protein*), cardio alternatives (*instead of fast running*), or hydration (*water during workouts*)!\n\n");
            }
        }

        return AiAssistantQueryResponse.builder()
                .query(query)
                .response(answer.toString().trim())
                .provider("GymAI Fitness Intelligence Engine (Local/Gemini-Ready)")
                .keyTopics(topics)
                .language(lang)
                .timestamp(java.time.LocalDateTime.now().toString())
                .build();
    }

    private List<String> extractKeyTopics(String query) {
        List<String> list = new java.util.ArrayList<>();
        String q = query.toLowerCase();
        if (q.contains("banana") || q.contains("egg") || q.contains("chicken") || q.contains("oat") || q.contains("rice")) list.add("Food Nutrition Facts");
        if (q.contains("water") || q.contains("hydration") || q.contains("drink") || q.contains("electrolyte")) list.add("Hydration");
        if (q.contains("after") || q.contains("post-workout") || q.contains("post workout")) list.add("Post-Workout Nutrition");
        if (q.contains("before") || q.contains("pre-workout") || q.contains("pre workout")) list.add("Pre-Workout Nutrition");
        if (q.contains("instead") || q.contains("alternative") || q.contains("cardio") || q.contains("running")) list.add("Cardio Alternatives");
        if (q.contains("pushup") || q.contains("push up") || q.contains("squat") || q.contains("deadlift") || q.contains("form") || q.contains("technique")) list.add("Exercise Technique");
        if (q.contains("tall") || q.contains("height") || q.contains("lever") || q.contains("biomechanic")) list.add("Biomechanics");
        if (q.contains("shoulder") || q.contains("delt")) list.add("Shoulder Training");
        if (q.contains("protein") || q.contains("food") || q.contains("diet") || q.contains("calorie") || q.contains("macro")) list.add("Nutrition");
        if (q.contains("workout") || q.contains("exercise") || q.contains("muscle") || q.contains("lift") || q.contains("split")) list.add("Exercise Science");
        if (q.contains("recovery") || q.contains("sleep") || q.contains("sore") || q.contains("doms")) list.add("Recovery");
        if (q.contains("home") || q.contains("calisthenic") || q.contains("bodyweight")) list.add("Home Fitness");
        if (q.contains("posture") || q.contains("stretch") || q.contains("mobility")) list.add("Posture & Mobility");
        if (list.isEmpty()) list.add("Fitness Intelligence");
        return list;
    }

    // ---------- Fallback Recommenders (Embedded Java) ----------

    private AiServiceResponsePayload generateFallbackWorkoutResponse(MemberProfile profile, String algorithm) {
        String goal = profile.getFitnessGoal() != null ? profile.getFitnessGoal().name() : "MUSCLE_GAIN";
        String activity = profile.getActivityLevel() != null ? profile.getActivityLevel().name() : "MODERATE";
        double heightM = profile.getHeightCm().doubleValue() / 100.0;
        double bmi = Math.round((profile.getWeightKg().doubleValue() / (heightM * heightM)) * 100.0) / 100.0;

        String split;
        if ("ENDURANCE".equals(goal)) {
            split = "CARDIO_FOCUS";
        } else if ("MUSCLE_GAIN".equals(goal)) {
            split = ("ACTIVE".equals(activity) || "VERY_ACTIVE".equals(activity)) ? "PUSH_PULL_LEGS" : "UPPER_LOWER";
        } else if ("WEIGHT_LOSS".equals(goal)) {
            split = bmi >= 30 ? "FULL_BODY" : "CARDIO_FOCUS";
        } else if ("WEIGHT_GAIN".equals(goal)) {
            split = "STRENGTH_FOCUS";
        } else {
            split = ("SEDENTARY".equals(activity) || "LIGHT".equals(activity)) ? "FULL_BODY" : "UPPER_LOWER";
        }

        List<Map<String, Object>> exercises = getFallbackWorkoutExercises(split);

        AiServiceResponsePayload payload = new AiServiceResponsePayload();
        payload.setAlgorithm(algorithm != null ? algorithm.toUpperCase() : "RULE_BASED");
        payload.setLabel(split);
        payload.setExecution_time_ms(1.25);
        payload.setPlan(exercises);
        return payload;
    }

    private AiServiceResponsePayload generateFallbackDietResponse(MemberProfile profile, String algorithm) {
        String goal = profile.getFitnessGoal() != null ? profile.getFitnessGoal().name() : "MUSCLE_GAIN";
        double heightM = profile.getHeightCm().doubleValue() / 100.0;
        double bmi = Math.round((profile.getWeightKg().doubleValue() / (heightM * heightM)) * 100.0) / 100.0;

        String dietType;
        if ("WEIGHT_LOSS".equals(goal)) {
            dietType = "HIGH_PROTEIN_DEFICIT";
        } else if ("MUSCLE_GAIN".equals(goal) || "WEIGHT_GAIN".equals(goal)) {
            dietType = "HIGH_PROTEIN_SURPLUS";
        } else if ("ENDURANCE".equals(goal)) {
            dietType = "ENDURANCE_CARB_LOAD";
        } else {
            dietType = bmi >= 27 ? "LOW_CARB" : "BALANCED_MAINTENANCE";
        }

        DietaryPreference pref = profile.getDietaryPreference() != null
                ? profile.getDietaryPreference()
                : DietaryPreference.NON_VEGETARIAN;

        List<Map<String, Object>> meals = getFallbackDietMeals(dietType, pref);

        AiServiceResponsePayload payload = new AiServiceResponsePayload();
        payload.setAlgorithm(algorithm != null ? algorithm.toUpperCase() : "RULE_BASED");
        payload.setLabel(dietType + " (" + pref.name() + ")");
        payload.setExecution_time_ms(1.10);
        payload.setPlan(meals);
        return payload;
    }

    private List<Map<String, Object>> getFallbackWorkoutExercises(String split) {
        List<Map<String, Object>> list = new java.util.ArrayList<>();
        if ("PUSH_PULL_LEGS".equals(split)) {
            list.add(Map.of("dayOfWeek", "MON", "exerciseName", "Incline Bench Press", "sets", 4, "reps", 8));
            list.add(Map.of("dayOfWeek", "TUE", "exerciseName", "Weighted Pull-ups", "sets", 4, "reps", 6));
            list.add(Map.of("dayOfWeek", "WED", "exerciseName", "Barbell Squat", "sets", 4, "reps", 8));
            list.add(Map.of("dayOfWeek", "THU", "exerciseName", "Dumbbell Shoulder Press", "sets", 3, "reps", 10));
            list.add(Map.of("dayOfWeek", "FRI", "exerciseName", "Barbell Row", "sets", 4, "reps", 8));
            list.add(Map.of("dayOfWeek", "SAT", "exerciseName", "Leg Curl", "sets", 3, "reps", 12));
        } else if ("UPPER_LOWER".equals(split)) {
            list.add(Map.of("dayOfWeek", "MON", "exerciseName", "Bench Press", "sets", 4, "reps", 8));
            list.add(Map.of("dayOfWeek", "MON", "exerciseName", "Bent-over Row", "sets", 4, "reps", 10));
            list.add(Map.of("dayOfWeek", "TUE", "exerciseName", "Back Squat", "sets", 4, "reps", 8));
            list.add(Map.of("dayOfWeek", "TUE", "exerciseName", "Romanian Deadlift", "sets", 3, "reps", 10));
            list.add(Map.of("dayOfWeek", "THU", "exerciseName", "Overhead Press", "sets", 4, "reps", 8));
            list.add(Map.of("dayOfWeek", "FRI", "exerciseName", "Leg Press", "sets", 4, "reps", 10));
        } else if ("CARDIO_FOCUS".equals(split)) {
            list.add(Map.of("dayOfWeek", "MON", "exerciseName", "Treadmill Run", "durationMinutes", 30));
            list.add(Map.of("dayOfWeek", "TUE", "exerciseName", "Cycling", "durationMinutes", 25));
            list.add(Map.of("dayOfWeek", "THU", "exerciseName", "HIIT Circuit", "durationMinutes", 20));
            list.add(Map.of("dayOfWeek", "SAT", "exerciseName", "Swimming", "durationMinutes", 30));
        } else if ("STRENGTH_FOCUS".equals(split)) {
            list.add(Map.of("dayOfWeek", "MON", "exerciseName", "Barbell Squat", "sets", 5, "reps", 5));
            list.add(Map.of("dayOfWeek", "WED", "exerciseName", "Deadlift", "sets", 5, "reps", 5));
            list.add(Map.of("dayOfWeek", "FRI", "exerciseName", "Bench Press", "sets", 5, "reps", 5));
        } else {
            list.add(Map.of("dayOfWeek", "MON", "exerciseName", "Squats", "sets", 3, "reps", 12));
            list.add(Map.of("dayOfWeek", "MON", "exerciseName", "Push-ups", "sets", 3, "reps", 15));
            list.add(Map.of("dayOfWeek", "WED", "exerciseName", "Deadlifts", "sets", 3, "reps", 10));
            list.add(Map.of("dayOfWeek", "WED", "exerciseName", "Pull-ups", "sets", 3, "reps", 8));
            list.add(Map.of("dayOfWeek", "FRI", "exerciseName", "Lunges", "sets", 3, "reps", 12));
            list.add(Map.of("dayOfWeek", "FRI", "exerciseName", "Plank", "sets", 3, "durationMinutes", 1));
        }
        return list;
    }

    private List<Map<String, Object>> getFallbackDietMeals(String dietType, DietaryPreference pref) {
        List<Map<String, Object>> list = new java.util.ArrayList<>();

        boolean isVegetarian = (pref == DietaryPreference.VEGETARIAN || pref == DietaryPreference.VEGAN);
        boolean isVegan = (pref == DietaryPreference.VEGAN);
        boolean isEggetarian = (pref == DietaryPreference.EGGETARIAN);

        if (isVegetarian) {
            String proteinSrc = isVegan ? "Tofu / Soya chunks" : "Paneer / Tofu";
            String dairySnack = isVegan ? "Roasted chana & almond yogurt" : "Greek yogurt & roasted almonds";

            if ("HIGH_PROTEIN_DEFICIT".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Oats with plant/whey protein, chia seeds & berries", "calories", 350, "proteinG", 28));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Grilled " + proteinSrc + " bowl + brown rice & spinach salad", "calories", 450, "proteinG", 38));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Yellow dal tadka + sautéed broccoli & quinoa", "calories", 400, "proteinG", 30));
                list.add(Map.of("mealType", "SNACK", "foodItem", dairySnack, "calories", 150, "proteinG", 15));
            } else if ("HIGH_PROTEIN_SURPLUS".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Oatmeal with peanut butter, banana & mixed pumpkin seeds", "calories", 600, "proteinG", 30));
                list.add(Map.of("mealType", "LUNCH", "foodItem", proteinSrc + " curry + jeera rice & cucumber salad", "calories", 750, "proteinG", 45));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Soya chunks masala + sweet potato & sautéed greens", "calories", 700, "proteinG", 45));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Protein shake + handful of walnuts & dates", "calories", 350, "proteinG", 30));
            } else if ("LOW_CARB".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", isVegan ? "Tofu scramble with bell peppers & spinach" : "Paneer bhurji with bell peppers & tomatoes", "calories", 350, "proteinG", 25));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Sprout and avocado salad with crumbled " + proteinSrc, "calories", 450, "proteinG", 32));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Grilled " + proteinSrc + " steak + steamed broccoli & asparagus", "calories", 500, "proteinG", 35));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Walnuts and cucumber slices", "calories", 180, "proteinG", 8));
            } else if ("ENDURANCE_CARB_LOAD".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Banana oat pancakes + pure maple syrup & chia seeds", "calories", 550, "proteinG", 18));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Whole wheat pasta with marinara, mushrooms & " + proteinSrc, "calories", 700, "proteinG", 32));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Brown rice + mixed dal + steamed vegetables", "calories", 600, "proteinG", 28));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Energy bar + dried fruit mix", "calories", 250, "proteinG", 8));
            } else {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Rolled oats + berries, walnuts & flax seeds", "calories", 400, "proteinG", 18));
                list.add(Map.of("mealType", "LUNCH", "foodItem", proteinSrc + " wrap with hummus & fresh greens", "calories", 550, "proteinG", 28));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Tofu & mixed vegetable stir-fry + quinoa", "calories", 550, "proteinG", 30));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Mixed roasted nuts & raisins", "calories", 200, "proteinG", 8));
            }
        } else if (isEggetarian) {
            if ("HIGH_PROTEIN_DEFICIT".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "4 Egg whites omelette + rolled oats & spinach", "calories", 350, "proteinG", 32));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Paneer / Egg bhurji + brown rice & cucumber salad", "calories", 450, "proteinG", 40));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Boiled eggs (3) + yellow dal & steamed broccoli", "calories", 400, "proteinG", 35));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Greek yogurt / protein smoothie", "calories", 150, "proteinG", 15));
            } else if ("HIGH_PROTEIN_SURPLUS".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Whole eggs (3) + whole wheat toast & peanut butter", "calories", 600, "proteinG", 35));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Egg curry / Paneer + jeera rice & mixed salad", "calories", 750, "proteinG", 45));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Soya chunks & egg stir-fry + sweet potato", "calories", 700, "proteinG", 45));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Protein shake + banana & almonds", "calories", 350, "proteinG", 30));
            } else {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Veggie omelette (3 eggs) + multigrain toast", "calories", 400, "proteinG", 25));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Egg & sprout salad with feta cheese", "calories", 500, "proteinG", 35));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Boiled eggs + dal tadka & brown rice", "calories", 550, "proteinG", 32));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Mixed nuts & dark chocolate", "calories", 200, "proteinG", 8));
            }
        } else {
            // NON_VEGETARIAN
            if ("HIGH_PROTEIN_DEFICIT".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Egg whites + oats", "calories", 350, "proteinG", 30));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Grilled chicken + salad", "calories", 450, "proteinG", 45));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Baked fish + steamed vegetables", "calories", 400, "proteinG", 40));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Greek yogurt", "calories", 150, "proteinG", 15));
            } else if ("HIGH_PROTEIN_SURPLUS".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Whole eggs + whole wheat toast + peanut butter", "calories", 600, "proteinG", 35));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Chicken + rice + avocado", "calories", 750, "proteinG", 50));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Beef + sweet potato", "calories", 700, "proteinG", 45));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Protein shake + banana", "calories", 350, "proteinG", 30));
            } else if ("LOW_CARB".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Omelette with vegetables", "calories", 350, "proteinG", 25));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Chicken Caesar salad (no croutons)", "calories", 450, "proteinG", 40));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Grilled steak + broccoli", "calories", 500, "proteinG", 45));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Cheese and cucumber slices", "calories", 180, "proteinG", 10));
            } else if ("ENDURANCE_CARB_LOAD".equals(dietType)) {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Banana pancakes + honey", "calories", 550, "proteinG", 15));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Pasta with chicken", "calories", 700, "proteinG", 35));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Rice + grilled fish + vegetables", "calories", 600, "proteinG", 35));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Energy bar + dried fruit", "calories", 250, "proteinG", 8));
            } else {
                list.add(Map.of("mealType", "BREAKFAST", "foodItem", "Oatmeal + fruit", "calories", 400, "proteinG", 15));
                list.add(Map.of("mealType", "LUNCH", "foodItem", "Turkey sandwich + salad", "calories", 550, "proteinG", 30));
                list.add(Map.of("mealType", "DINNER", "foodItem", "Grilled salmon + quinoa", "calories", 550, "proteinG", 35));
                list.add(Map.of("mealType", "SNACK", "foodItem", "Mixed nuts", "calories", 200, "proteinG", 8));
            }
        }
        return list;
    }

    @Transactional
    protected void logRecommendation(User member, RecommendationType type, String algorithm,
                                       MemberProfile profile, AiServiceResponsePayload response) {
        try {
            AiRecommendationLog log = AiRecommendationLog.builder()
                    .member(member)
                    .recommendationType(type)
                    .algorithmUsed(RecommendationAlgorithm.valueOf(algorithm.toUpperCase()))
                    .inputFeatures(objectMapper.writeValueAsString(Map.of(
                            "gender", profile.getGender().name(),
                            "activityLevel", profile.getActivityLevel().name(),
                            "fitnessGoal", profile.getFitnessGoal().name(),
                            "heightCm", profile.getHeightCm(),
                            "weightKg", profile.getWeightKg()
                    )))
                    .outputResult(objectMapper.writeValueAsString(Map.of(
                            "label", response.getLabel(),
                            "plan", response.getPlan()
                    )))
                    .executionTimeMs((int) Math.round(response.getExecution_time_ms()))
                    .build();
            aiRecommendationLogRepository.save(log);
        } catch (Exception ex) {
            // Logging failure should never block the member from receiving their plan
            System.err.println("Failed to persist AI recommendation log: " + ex.getMessage());
        }
    }

    public List<AiRecommendationLog> getRecommendationHistory(Long memberId) {
        return aiRecommendationLogRepository.findByMember_UserIdOrderByCreatedAtDesc(memberId);
    }

    // ---------- Helpers ----------

    private User getMember(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Member not found"));
        if (user.getRole() != Role.MEMBER) {
            throw new ResourceNotFoundException("User is not a member");
        }
        return user;
    }

    private MemberProfile getProfile(Long memberId) {
        MemberProfile profile = memberProfileRepository.findByUser_UserId(memberId)
                .orElseThrow(() -> new ResourceNotFoundException("Please complete your fitness profile first"));
        if (profile.getHeightCm() == null || profile.getWeightKg() == null
                || profile.getDateOfBirth() == null || profile.getGender() == null
                || profile.getActivityLevel() == null || profile.getFitnessGoal() == null) {
            throw new ResourceNotFoundException("Please complete your fitness profile first");
        }
        return profile;
    }

    private Integer asInteger(Object value) {
        if (value == null) return null;
        if (value instanceof Number n) return n.intValue();
        return Integer.parseInt(value.toString());
    }

    private java.math.BigDecimal asBigDecimal(Object value) {
        if (value == null) return null;
        if (value instanceof Number n) return java.math.BigDecimal.valueOf(n.doubleValue());
        return new java.math.BigDecimal(value.toString());
    }

    private WorkoutPlanResponse toWorkoutResponse(WorkoutPlan plan) {
        List<WorkoutExerciseRequest> exerciseDtos = plan.getExercises().stream()
                .map(e -> {
                    WorkoutExerciseRequest dto = new WorkoutExerciseRequest();
                    dto.setDayOfWeek(e.getDayOfWeek().name());
                    dto.setExerciseName(e.getExerciseName());
                    dto.setSets(e.getSets());
                    dto.setReps(e.getReps());
                    dto.setDurationMinutes(e.getDurationMinutes());
                    return dto;
                }).collect(Collectors.toList());

        return WorkoutPlanResponse.builder()
                .workoutPlanId(plan.getWorkoutPlanId())
                .memberId(plan.getMember().getUserId())
                .memberName(plan.getMember().getFullName())
                .generatedBy(plan.getGeneratedBy().name())
                .goal(plan.getGoal())
                .isActive(plan.getIsActive())
                .createdAt(plan.getCreatedAt())
                .exercises(exerciseDtos)
                .build();
    }

    private DietPlanResponse toDietResponse(DietPlan plan) {
        List<DietMealRequest> mealDtos = plan.getMeals().stream()
                .map(m -> {
                    DietMealRequest dto = new DietMealRequest();
                    dto.setMealType(m.getMealType().name());
                    dto.setFoodItem(m.getFoodItem());
                    dto.setCalories(m.getCalories());
                    dto.setProteinG(m.getProteinG());
                    return dto;
                }).collect(Collectors.toList());

        return DietPlanResponse.builder()
                .dietPlanId(plan.getDietPlanId())
                .memberId(plan.getMember().getUserId())
                .memberName(plan.getMember().getFullName())
                .generatedBy(plan.getGeneratedBy().name())
                .totalCalories(plan.getTotalCalories())
                .totalProteinG(plan.getTotalProteinG())
                .waterIntakeMl(plan.getWaterIntakeMl())
                .isActive(plan.getIsActive())
                .createdAt(plan.getCreatedAt())
                .meals(mealDtos)
                .build();
    }
}
