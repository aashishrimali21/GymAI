import os
import sys
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY, TA_LEFT, TA_RIGHT

BASE_DIR = r"c:\Users\ASHISH\Desktop\GymAI"
ASSETS_DIR = os.path.join(BASE_DIR, "scratch", "assets")
OUTPUT_PDF_PROJECT = os.path.join(BASE_DIR, "GYMAI_PROJECT_REPORT.pdf")
OUTPUT_PDF_DESKTOP = r"c:\Users\ASHISH\Desktop\GYMAI_PROJECT_REPORT.pdf"

class AcademicNumberedCanvas(canvas.Canvas):
    """
    Two-tier page numbering canvas matching Silver Oak University guidelines:
    - Page 1: Title / Cover page (no header, no footer)
    - Pages 2 to 10: Preliminary pages (Roman numerals 'ii' to 'x', footer with college name)
    - Pages 11 onwards: Main chapters (Running header, Arabic numerals '1' to 'N', footer with college name)
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        page = self._pageNumber
        w, h = A4
        self.saveState()
        
        # Prelim pages: ii to x
        if 2 <= page <= 10:
            roman_map = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"]
            num_str = roman_map[page - 1] if page - 1 < len(roman_map) else str(page)
            self.setFont("Times-Roman", 10)
            self.drawCentredString(w / 2.0, 58, num_str)
            self.setLineWidth(0.6)
            self.setStrokeColor(colors.HexColor("#334155"))
            self.line(54, 48, w - 54, 48)
            self.setFont("Times-Bold", 8.5)
            self.drawCentredString(w / 2.0, 36, "Silver Oak College of Computer Application")
            
        elif page >= 11:
            arabic_num = str(page - 10)
            # Running Header
            self.setFont("Times-Roman", 8.5)
            self.drawCentredString(w / 2.0, 804, "GYMAI - INTELLIGENT GYM MANAGEMENT & AI RECOMMENDATION SYSTEM")
            self.setLineWidth(0.6)
            self.setStrokeColor(colors.HexColor("#334155"))
            self.line(54, 796, w - 54, 796)
            
            # Running Footer
            self.setFont("Times-Roman", 10)
            self.drawCentredString(w / 2.0, 58, arabic_num)
            self.line(54, 48, w - 54, 48)
            self.setFont("Times-Bold", 8.5)
            self.drawCentredString(w / 2.0, 36, "Silver Oak College of Computer Application")
            
        self.restoreState()
        super().showPage()

def build_pdf():
    doc = SimpleDocTemplate(
        OUTPUT_PDF_PROJECT,
        pagesize=A4,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54,
    )
    
    styles = getSampleStyleSheet()
    
    # Custom typography conforming to guidelines (Times New Roman exclusively)
    style_cover_head = ParagraphStyle('CoverHead', parent=styles['Normal'], fontName='Times-Bold', fontSize=14, leading=18, alignment=TA_CENTER)
    style_cover_title = ParagraphStyle('CoverTitle', parent=styles['Normal'], fontName='Times-Bold', fontSize=20, leading=24, alignment=TA_CENTER, textColor=colors.HexColor('#0F172A'))
    style_cover_sub = ParagraphStyle('CoverSub', parent=styles['Normal'], fontName='Times-Bold', fontSize=11, leading=15, alignment=TA_CENTER, textColor=colors.HexColor('#1E293B'))
    style_cover_body = ParagraphStyle('CoverBody', parent=styles['Normal'], fontName='Times-Roman', fontSize=11, leading=15, alignment=TA_CENTER)
    style_cover_deg = ParagraphStyle('CoverDeg', parent=styles['Normal'], fontName='Times-Bold', fontSize=12, leading=16, alignment=TA_CENTER)
    
    style_cert_title = ParagraphStyle('CertTitle', parent=styles['Normal'], fontName='Times-Bold', fontSize=15, leading=19, alignment=TA_CENTER)
    style_cert_date = ParagraphStyle('CertDate', parent=styles['Normal'], fontName='Times-Bold', fontSize=11, leading=15, alignment=TA_RIGHT)
    style_cert_body = ParagraphStyle('CertBody', parent=styles['Normal'], fontName='Times-Roman', fontSize=11, leading=17, alignment=TA_JUSTIFY, firstLineIndent=20)
    style_cert_sign = ParagraphStyle('CertSign', parent=styles['Normal'], fontName='Times-Bold', fontSize=10.5, leading=14, alignment=TA_CENTER)

    style_chap_num = ParagraphStyle('ChapNum', parent=styles['Normal'], fontName='Times-Bold', fontSize=15, leading=19, alignment=TA_CENTER, spaceAfter=2)
    style_chap_title = ParagraphStyle('ChapTitle', parent=styles['Normal'], fontName='Times-Bold', fontSize=15, leading=19, alignment=TA_CENTER, spaceAfter=14)
    
    style_sec_h1 = ParagraphStyle('SecH1', parent=styles['Normal'], fontName='Times-Bold', fontSize=12.5, leading=16, spaceBefore=8, spaceAfter=4, keepWithNext=True)
    style_sec_h2 = ParagraphStyle('SecH2', parent=styles['Normal'], fontName='Times-BoldItalic', fontSize=10.5, leading=13.5, spaceBefore=6, spaceAfter=3, keepWithNext=True)
    
    style_body = ParagraphStyle('Body', parent=styles['Normal'], fontName='Times-Roman', fontSize=10, leading=14, alignment=TA_JUSTIFY, spaceAfter=5)
    style_bullet = ParagraphStyle('Bullet', parent=styles['Normal'], fontName='Times-Roman', fontSize=9.5, leading=13.5, alignment=TA_JUSTIFY, leftIndent=15, spaceAfter=3.5)
    
    style_tbl_cell = ParagraphStyle('TblCell', parent=styles['Normal'], fontName='Times-Roman', fontSize=8, leading=10.5, alignment=TA_LEFT)
    style_tbl_cell_center = ParagraphStyle('TblCellCenter', parent=styles['Normal'], fontName='Times-Roman', fontSize=8, leading=10.5, alignment=TA_CENTER)
    style_tbl_hdr = ParagraphStyle('TblHdr', parent=styles['Normal'], fontName='Times-Bold', fontSize=8.5, leading=11, alignment=TA_CENTER, textColor=colors.HexColor('#0F172A'))
    
    style_caption = ParagraphStyle('Caption', parent=styles['Normal'], fontName='Times-Bold', fontSize=9, leading=12, alignment=TA_CENTER, spaceBefore=4, spaceAfter=4)
    
    style_code = ParagraphStyle('Code', parent=styles['Normal'], fontName='Courier', fontSize=7.2, leading=9.5, textColor=colors.HexColor('#1E293B'))
    
    style_toc_title = ParagraphStyle('TocTitle', parent=styles['Normal'], fontName='Times-Bold', fontSize=9.5, leading=12.5, alignment=TA_LEFT)
    style_toc_page = ParagraphStyle('TocPage', parent=styles['Normal'], fontName='Times-Bold', fontSize=9.5, leading=12.5, alignment=TA_RIGHT)
    style_toc_dots = ParagraphStyle('TocDots', parent=styles['Normal'], fontName='Times-Roman', fontSize=9, leading=12.5, alignment=TA_CENTER, textColor=colors.HexColor('#64748B'))

    story = []
    
    logo_path = os.path.join(ASSETS_DIR, "silver_oak_logo.png")
    
    # =========================================================================
    # PAGE 1: TITLE / COVER PAGE
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("A PROJECT REPORT", style_cover_head))
    story.append(Spacer(1, 4))
    story.append(Paragraph("ON", style_cover_head))
    story.append(Spacer(1, 8))
    story.append(Paragraph("GYMAI", style_cover_title))
    story.append(Spacer(1, 4))
    story.append(Paragraph("AN INTELLIGENT AI-POWERED WORKOUT &amp; DIET RECOMMENDATION SYSTEM WITH HYBRID GYM MANAGEMENT", style_cover_sub))
    story.append(Spacer(1, 18))
    
    story.append(Paragraph("Submitted to", style_cover_body))
    story.append(Spacer(1, 3))
    story.append(Paragraph("<b>Silver Oak College of Computer Application</b>", style_cover_deg))
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("In Partial fulfilment of the<br/>requirements for the 3<sup>rd</sup> Semester Project of", style_cover_body))
    story.append(Spacer(1, 6))
    story.append(Paragraph("MASTER OF SCIENCE IN<br/>INFORMATION &amp; TECHNOLOGY<br/>(MSCIT)", style_cover_deg))
    story.append(Spacer(1, 10))
    story.append(Paragraph("<b>Academic Year: 2026-2027</b>", style_cover_body))
    story.append(Spacer(1, 18))
    
    if os.path.exists(logo_path):
        story.append(Image(logo_path, width=290, height=63))
    story.append(Spacer(1, 10))
    story.append(Paragraph("<b>Silver Oak College of Computer Application</b><br/>Department of Computer Application", style_cover_body))
    story.append(Spacer(1, 26))
    
    sub_table_data = [
        [
            Paragraph("<b>Submitted By:</b><br/>Ashish Shrimali<br/>2504070200053", ParagraphStyle('SubL', parent=styles['Normal'], fontName='Times-Roman', fontSize=10.5, leading=15, alignment=TA_LEFT)),
            Paragraph("<b>Guided By:</b><br/>Ms. Ritika Savaliya<br/>Assistant Professor,<br/>SOCCA", ParagraphStyle('SubR', parent=styles['Normal'], fontName='Times-Roman', fontSize=10.5, leading=15, alignment=TA_RIGHT))
        ]
    ]
    sub_table = Table(sub_table_data, colWidths=[240, 240])
    sub_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
        ('BOTTOMPADDING', (0,0), (-1,-1), 0),
        ('TOPPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(sub_table)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 2: CERTIFICATE (Page ii)
    # =========================================================================
    story.append(Spacer(1, 10))
    if os.path.exists(logo_path):
        story.append(Image(logo_path, width=280, height=60))
    story.append(Spacer(1, 16))
    story.append(Paragraph("CERTIFICATE", style_cert_title))
    story.append(Spacer(1, 14))
    story.append(Paragraph("<b>Date:</b> 27-10-2026", style_cert_date))
    story.append(Spacer(1, 16))
    
    cert_text = (
        "This is to certify that the project entitled <b>“GYMAI: AN INTELLIGENT AI-POWERED WORKOUT "
        "&amp; DIET RECOMMENDATION SYSTEM WITH HYBRID GYM MANAGEMENT”</b> has been carried out by "
        "<b>Ashish Shrimali (2504070200053)</b> under the guidance of <b>Ms. Ritika Savaliya</b> "
        "in fulfillment of the 3<sup>rd</sup> Semester <b>Software Project II (IOM6043C)</b> at "
        "Silver Oak College of Computer Application, Silver Oak University, Ahmedabad during "
        "academic year 2026-2027."
    )
    story.append(Paragraph(cert_text, style_cert_body))
    story.append(Spacer(1, 110))
    
    sign_row1 = [
        [
            Paragraph("______________________<br/><b>Internal Guide</b><br/>Ms. Ritika Savaliya", style_cert_sign),
            Paragraph("______________________<br/><b>External Examiner</b><br/>&nbsp;", style_cert_sign)
        ]
    ]
    t_sign1 = Table(sign_row1, colWidths=[240, 240])
    t_sign1.setStyle(TableStyle([('ALIGN', (0,0), (-1,-1), 'CENTER'), ('VALIGN', (0,0), (-1,-1), 'TOP')]))
    story.append(t_sign1)
    
    story.append(Spacer(1, 65))
    sign_row2 = [
        [
            Paragraph("________________________________________<br/><b>Head of Department</b><br/>Department of Computer Application", style_cert_sign)
        ]
    ]
    t_sign2 = Table(sign_row2, colWidths=[480])
    t_sign2.setStyle(TableStyle([('ALIGN', (0,0), (-1,-1), 'CENTER')]))
    story.append(t_sign2)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 3: STUDENT DECLARATION (Page iii)
    # =========================================================================
    story.append(Spacer(1, 20))
    story.append(Paragraph("STUDENT DECLARATION", style_cert_title))
    story.append(Spacer(1, 28))
    
    dec_p1 = (
        "I hereby declare that the project entitled <b>\"GYMAI: AN INTELLIGENT AI-POWERED WORKOUT "
        "&amp; DIET RECOMMENDATION SYSTEM WITH HYBRID GYM MANAGEMENT\"</b> submitted in partial fulfilment "
        "of the requirements for the 3<sup>rd</sup> Semester of Master of Science in Information &amp; Technology "
        "(MSCIT) is an original work carried out by me under the guidance of <b>Ms. Ritika Savaliya</b>. I "
        "further declare that this project report, or any part thereof, has not been submitted by me or any "
        "other person for the award of any other degree or diploma of this or any other university."
    )
    story.append(Paragraph(dec_p1, style_cert_body))
    story.append(Spacer(1, 18))
    
    dec_p2 = (
        "I also declare that all the information furnished in this project report is based on my own study, "
        "analysis, and implementation, and due acknowledgement has been made wherever the work of "
        "others has been referred to."
    )
    story.append(Paragraph(dec_p2, style_cert_body))
    story.append(Spacer(1, 140))
    
    dec_footer = [
        [
            Paragraph("<b>Place:</b> Ahmedabad<br/><b>Date:</b> 27-10-2026", ParagraphStyle('DecL', parent=styles['Normal'], fontName='Times-Roman', fontSize=11, leading=16)),
            Paragraph("<b>Ashish Shrimali</b><br/>2504070200053", ParagraphStyle('DecR', parent=styles['Normal'], fontName='Times-Bold', fontSize=11, leading=16, alignment=TA_RIGHT))
        ]
    ]
    t_dec = Table(dec_footer, colWidths=[240, 240])
    t_dec.setStyle(TableStyle([('VALIGN', (0,0), (-1,-1), 'TOP')]))
    story.append(t_dec)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 4: ACKNOWLEDGMENT (Page iv)
    # =========================================================================
    story.append(Spacer(1, 20))
    story.append(Paragraph("ACKNOWLEDGMENT", style_cert_title))
    story.append(Spacer(1, 24))
    
    ack_p1 = (
        "The development of the <b>GymAI (Intelligent Gym Management &amp; AI Recommendation System)</b> was a "
        "collaborative, technically challenging, and rewarding undertaking, and I am deeply grateful to all who "
        "contributed to its successful completion."
    )
    story.append(Paragraph(ack_p1, style_body))
    story.append(Spacer(1, 8))
    
    ack_p2 = (
        "I extend my sincere appreciation to <b>Ms. Ritika Savaliya</b> for her invaluable guidance, continuous support, "
        "and technical expertise throughout this project. Her insightful feedback and direction were instrumental "
        "in shaping the system's architecture, machine learning model evaluation, and backend-to-frontend integration."
    )
    story.append(Paragraph(ack_p2, style_body))
    story.append(Spacer(1, 8))
    
    ack_p3 = (
        "I am also grateful to the <b>Department of Computer Application, Silver Oak College of Computer Application</b>, "
        "for providing the essential resources, computing labs, and institutional infrastructure that made the development "
        "and evaluation of this application possible. Their continuous academic encouragement has been invaluable."
    )
    story.append(Paragraph(ack_p3, style_body))
    story.append(Spacer(1, 8))
    
    ack_p4 = (
        "Furthermore, I express my gratitude to the gym trainers, fitness mentors, and fellow students who generously "
        "participated in the requirement-gathering, synthetic biometric data verification, and user acceptance testing phases. "
        "Their practical domain feedback ensured that the algorithmic recommendations align with sound exercise physiology "
        "and nutritional standards."
    )
    story.append(Paragraph(ack_p4, style_body))
    story.append(Spacer(1, 8))
    
    ack_p5 = (
        "This project would not have been possible without the collective efforts and encouragement of everyone involved. "
        "I am truly grateful for their contributions and unwavering support."
    )
    story.append(Paragraph(ack_p5, style_body))
    story.append(Spacer(1, 35))
    
    ack_sign = [
        [
            Paragraph("", styles['Normal']),
            Paragraph("<b>Ashish Shrimali</b><br/>(2504070200053)<br/>MSCIT, Semester 3", ParagraphStyle('AckSign', parent=styles['Normal'], fontName='Times-Roman', fontSize=10.5, leading=15, alignment=TA_RIGHT))
        ]
    ]
    t_ack = Table(ack_sign, colWidths=[240, 240])
    story.append(t_ack)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 5: ABSTRACT (Page v)
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("ABSTRACT", style_cert_title))
    story.append(Spacer(1, 18))
    
    abs_p1 = (
        "<b>GymAI</b> is an intelligent, full-stack, enterprise-grade Gym Management and Personalized Health "
        "Recommendation System designed to bridge the fundamental divide between administrative gym software and "
        "adaptive fitness coaching. Traditional gym management software exclusively addresses administrative "
        "workflows—such as member registration, membership renewals, and manual attendance logging—while treating "
        "workout programming and diet prescription as disconnected afterthoughts. Conversely, mainstream commercial "
        "fitness applications offer rigid, one-size-fits-all routines that fail to adapt to individual physiological "
        "variables including Body Mass Index (BMI), Basal Metabolic Rate (BMR), metabolic activity levels, and specific "
        "fitness goals. GymAI overcomes these limitations through a modular, decoupled three-tier microservice architecture."
    )
    story.append(Paragraph(abs_p1, style_body))
    story.append(Spacer(1, 6))
    
    abs_p2 = (
        "The application integrates a modern <b>Angular 19</b> responsive Single Page Application (SPA), a robust "
        "<b>Java 17 / Spring Boot 3.3.2</b> RESTful service layer with JSON Web Token (JWT) stateless security and "
        "Spring Data JPA, and an ACID-compliant <b>MySQL 8.x</b> relational database. A cornerstone innovation of the "
        "system is its dedicated <b>Python FastAPI</b> Machine Learning Microservice. The ML engine implements and "
        "benchmarks three distinct recommendation paradigms: an expert Domain Rule-Based System, a Decision Tree "
        "Classifier, and an ensemble Random Forest Classifier. The engine dynamically ingests member biometrics "
        "(age, gender, height, weight, BMI, activity frequency, and dietary preferences) to recommend structured "
        "workout splits (Push-Pull-Legs, Upper-Lower, Full-Body, Cardio-Focus, Strength-Focus) and calculated caloric "
        "and macronutrient dietary regimens."
    )
    story.append(Paragraph(abs_p2, style_body))
    story.append(Spacer(1, 6))
    
    abs_p3 = (
        "Empirical evaluation over a rigorous 6,000-instance balanced synthetic dataset demonstrates that the Random Forest "
        "model achieves superior predictive accuracy (92.67% for diet plans and 90.67% for workout splits), while the "
        "Decision Tree model provides instantaneous sub-millisecond inference latency (0.0017 ms). Furthermore, GymAI "
        "incorporates role-based access control (Admin, Trainer, Member), real-time biometric tracking, automated attendance, "
        "trainer assignment, and longitudinal visual progress tracking. The project adheres rigorously to the Software "
        "Development Life Cycle (SDLC), delivering an end-to-end, scalable, and research-backed fitness management ecosystem."
    )
    story.append(Paragraph(abs_p3, style_body))
    story.append(Spacer(1, 10))
    
    abs_kw = (
        "<b>Keywords:</b> Gym Management System, Artificial Intelligence, Machine Learning, Decision Tree, "
        "Random Forest, Rule-Based Engine, Spring Boot, Angular, MySQL, Personalized Fitness &amp; Diet."
    )
    story.append(Paragraph(abs_kw, style_body))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 6: TABLE OF CONTENTS (Part 1) (Page vi)
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("TABLE OF CONTENTS", style_cert_title))
    story.append(Spacer(1, 16))
    
    toc_data_1 = [
        [Paragraph("Title Page", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("I", style_toc_page)],
        [Paragraph("Certificate", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("ii", style_toc_page)],
        [Paragraph("Student Declaration", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("iii", style_toc_page)],
        [Paragraph("Acknowledgement", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("iv", style_toc_page)],
        [Paragraph("Abstract", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("v", style_toc_page)],
        [Paragraph("Table of Contents", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("vi", style_toc_page)],
        [Paragraph("List of Figures", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("viii", style_toc_page)],
        [Paragraph("List of Tables", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("ix", style_toc_page)],
        [Paragraph("List of Abbreviations", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("x", style_toc_page)],
        [Paragraph("<b>Chapter 1: Introduction</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>1</b>", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;1.1 Background", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("1", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;1.2 Problem Statement", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("1", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;1.3 Objectives of the Project", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("1", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;1.4 Scope of the Project", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("2", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;1.5 Organization of the Report", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("2", style_toc_page)],
        [Paragraph("<b>Chapter 2: Literature Review</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>3</b>", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;2.1 Existing Systems &amp; Limitations", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("3", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;2.2 Comparative Analysis", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("3", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;2.3 Summary of Survey", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("3", style_toc_page)],
        [Paragraph("<b>Chapter 3: System Requirement Analysis</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>4</b>", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;3.1 Functional Requirements", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("4", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;3.2 Non-Functional Requirements", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("4", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;3.3 Hardware Requirements", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("5", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;3.4 Software Requirements", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("5", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;3.5 Feasibility Study", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("5", style_toc_page)],
    ]
    t_toc_1 = Table(toc_data_1, colWidths=[200, 240, 40])
    t_toc_1.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 1.8),
        ('TOPPADDING', (0,0), (-1,-1), 1.8),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(t_toc_1)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 7: TABLE OF CONTENTS (Part 2) (Page vii)
    # =========================================================================
    story.append(Spacer(1, 15))
    toc_data_2 = [
        [Paragraph("<b>Chapter 4: System Design and Methodology</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>6</b>", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;4.1 System Architecture", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("6", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;4.2 Entity-Relationship (ER) Diagram", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("7", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;4.3 Database Schema Design", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("8", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;4.4 UML Use Case Diagram", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("9", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;4.5 Class Diagram of Architecture", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("10", style_toc_page)],
        [Paragraph("<b>Chapter 5: Implementation and Coding</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>11</b>", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;5.1 Development Environment", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("11", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;5.2 Module Description", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("11", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;5.3 Coding Standards", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("11", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;5.4 Sample Code Snippets", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("12", style_toc_page)],
        [Paragraph("<b>Chapter 6: Testing and Results Analysis</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>13</b>", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;6.1 Testing Objectives", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("13", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;6.2 Testing Methods", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("13", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;6.3 Test Cases", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("13", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;6.4 Results Analysis &amp; ML Comparison", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("14", style_toc_page)],
        [Paragraph("<b>Chapter 7: Conclusion and Future Scope</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>15</b>", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;7.1 Conclusion", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("15", style_toc_page)],
        [Paragraph("&nbsp;&nbsp;&nbsp;&nbsp;7.2 Future Scope", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("15", style_toc_page)],
        [Paragraph("<b>Bibliography &amp; References</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>16</b>", style_toc_page)],
        [Paragraph("<b>Appendices</b>", style_toc_title), Paragraph(". . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . .", style_toc_dots), Paragraph("<b>17</b>", style_toc_page)],
    ]
    t_toc_2 = Table(toc_data_2, colWidths=[200, 240, 40])
    t_toc_2.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ]))
    story.append(t_toc_2)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 8: LIST OF FIGURES (Page viii)
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("LIST OF FIGURES", style_cert_title))
    story.append(Spacer(1, 24))
    
    fig_data = [
        [Paragraph("<b>Figure No.</b>", style_tbl_hdr), Paragraph("<b>Title</b>", style_tbl_hdr), Paragraph("<b>Page No.</b>", style_tbl_hdr)],
        [Paragraph("Figure 4.1", style_tbl_cell_center), Paragraph("System Architecture Diagram of GymAI Platform", style_tbl_cell), Paragraph("6", style_tbl_cell_center)],
        [Paragraph("Figure 4.2", style_tbl_cell_center), Paragraph("Entity-Relationship (ER) Diagram of GymAI System", style_tbl_cell), Paragraph("7", style_tbl_cell_center)],
        [Paragraph("Figure 4.3", style_tbl_cell_center), Paragraph("UML Use Case Diagram of GymAI Application", style_tbl_cell), Paragraph("9", style_tbl_cell_center)],
        [Paragraph("Figure 4.4", style_tbl_cell_center), Paragraph("Class Diagram of GymAI System Architecture", style_tbl_cell), Paragraph("10", style_tbl_cell_center)],
        [Paragraph("Figure 6.1", style_tbl_cell_center), Paragraph("Machine Learning Model Performance Comparison Chart", style_tbl_cell), Paragraph("14", style_tbl_cell_center)],
    ]
    t_fig = Table(fig_data, colWidths=[80, 330, 70])
    t_fig.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(t_fig)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 9: LIST OF TABLES (Page ix)
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("LIST OF TABLES", style_cert_title))
    story.append(Spacer(1, 24))
    
    tbl_list_data = [
        [Paragraph("<b>Table No.</b>", style_tbl_hdr), Paragraph("<b>Title</b>", style_tbl_hdr), Paragraph("<b>Page No.</b>", style_tbl_hdr)],
        [Paragraph("Table 2.1", style_tbl_cell_center), Paragraph("Comparative Analysis of Fitness &amp; Gym Systems", style_tbl_cell), Paragraph("3", style_tbl_cell_center)],
        [Paragraph("Table 3.1", style_tbl_cell_center), Paragraph("Functional Requirements Specification", style_tbl_cell), Paragraph("4", style_tbl_cell_center)],
        [Paragraph("Table 3.2", style_tbl_cell_center), Paragraph("Hardware Requirements Specification", style_tbl_cell), Paragraph("5", style_tbl_cell_center)],
        [Paragraph("Table 3.3", style_tbl_cell_center), Paragraph("Software Requirements Specification", style_tbl_cell), Paragraph("5", style_tbl_cell_center)],
        [Paragraph("Table 4.1", style_tbl_cell_center), Paragraph("Database Table — users", style_tbl_cell), Paragraph("8", style_tbl_cell_center)],
        [Paragraph("Table 4.2", style_tbl_cell_center), Paragraph("Database Table — member_profiles", style_tbl_cell), Paragraph("8", style_tbl_cell_center)],
        [Paragraph("Table 4.3", style_tbl_cell_center), Paragraph("Database Table — workout_plans &amp; exercises", style_tbl_cell), Paragraph("8", style_tbl_cell_center)],
        [Paragraph("Table 4.4", style_tbl_cell_center), Paragraph("Database Table — diet_plans &amp; meals", style_tbl_cell), Paragraph("8", style_tbl_cell_center)],
        [Paragraph("Table 6.1", style_tbl_cell_center), Paragraph("Test Cases for Authentication &amp; Access Control Module", style_tbl_cell), Paragraph("13", style_tbl_cell_center)],
        [Paragraph("Table 6.2", style_tbl_cell_center), Paragraph("Test Cases for Member Profile &amp; Biometrics Module", style_tbl_cell), Paragraph("13", style_tbl_cell_center)],
        [Paragraph("Table 6.3", style_tbl_cell_center), Paragraph("Test Cases for AI Recommendation &amp; Model Evaluation Module", style_tbl_cell), Paragraph("14", style_tbl_cell_center)],
        [Paragraph("Table 6.4", style_tbl_cell_center), Paragraph("Machine Learning Benchmark Evaluation Results", style_tbl_cell), Paragraph("14", style_tbl_cell_center)],
    ]
    t_tbl = Table(tbl_list_data, colWidths=[80, 330, 70])
    t_tbl.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_tbl)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 10: LIST OF ABBREVIATIONS (Page x)
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("LIST OF ABBREVIATIONS", style_cert_title))
    story.append(Spacer(1, 24))
    
    abbr_data = [
        [Paragraph("<b>Abbreviation</b>", style_tbl_hdr), Paragraph("<b>Full Form</b>", style_tbl_hdr)],
        [Paragraph("SDLC", style_tbl_cell_center), Paragraph("Software Development Life Cycle", style_tbl_cell)],
        [Paragraph("AI", style_tbl_cell_center), Paragraph("Artificial Intelligence", style_tbl_cell)],
        [Paragraph("ML", style_tbl_cell_center), Paragraph("Machine Learning", style_tbl_cell)],
        [Paragraph("ER Diagram", style_tbl_cell_center), Paragraph("Entity-Relationship Diagram", style_tbl_cell)],
        [Paragraph("UML", style_tbl_cell_center), Paragraph("Unified Modeling Language", style_tbl_cell)],
        [Paragraph("GUI", style_tbl_cell_center), Paragraph("Graphical User Interface", style_tbl_cell)],
        [Paragraph("SQL", style_tbl_cell_center), Paragraph("Structured Query Language", style_tbl_cell)],
        [Paragraph("RDBMS", style_tbl_cell_center), Paragraph("Relational Database Management System", style_tbl_cell)],
        [Paragraph("IDE", style_tbl_cell_center), Paragraph("Integrated Development Environment", style_tbl_cell)],
        [Paragraph("SDK", style_tbl_cell_center), Paragraph("Software Development Kit", style_tbl_cell)],
        [Paragraph("API", style_tbl_cell_center), Paragraph("Application Programming Interface", style_tbl_cell)],
        [Paragraph("REST", style_tbl_cell_center), Paragraph("Representational State Transfer", style_tbl_cell)],
        [Paragraph("JWT", style_tbl_cell_center), Paragraph("JSON Web Token", style_tbl_cell)],
        [Paragraph("RBAC", style_tbl_cell_center), Paragraph("Role-Based Access Control", style_tbl_cell)],
        [Paragraph("JPA", style_tbl_cell_center), Paragraph("Java Persistence API", style_tbl_cell)],
        [Paragraph("BMI", style_tbl_cell_center), Paragraph("Body Mass Index", style_tbl_cell)],
        [Paragraph("BMR", style_tbl_cell_center), Paragraph("Basal Metabolic Rate", style_tbl_cell)],
        [Paragraph("SPA", style_tbl_cell_center), Paragraph("Single Page Application", style_tbl_cell)],
        [Paragraph("UI/UX", style_tbl_cell_center), Paragraph("User Interface / User Experience", style_tbl_cell)],
        [Paragraph("CRUD", style_tbl_cell_center), Paragraph("Create, Read, Update, Delete", style_tbl_cell)],
        [Paragraph("UAT", style_tbl_cell_center), Paragraph("User Acceptance Testing", style_tbl_cell)],
        [Paragraph("SOCCA", style_tbl_cell_center), Paragraph("Silver Oak College of Computer Application", style_tbl_cell)],
    ]
    t_abbr = Table(abbr_data, colWidths=[120, 360])
    t_abbr.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
    ]))
    story.append(t_abbr)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 11: CHAPTER 1: INTRODUCTION (Page 1)
    # =========================================================================
    story.append(Paragraph("CHAPTER 1", style_chap_num))
    story.append(Paragraph("Introduction", style_chap_title))
    
    story.append(Paragraph("1.1 Background", style_sec_h1))
    c1_bg = (
        "In modern society, physical fitness and preventative health management have emerged as paramount priorities "
        "for students, working professionals, and athletes alike. The explosive growth of commercial fitness centers, "
        "gymnasiums, and athletic clubs has created an unprecedented demand for structured, scientifically sound workout "
        "routines and dietary guidance. Historically, gym management relied heavily on manual paper registers, physical logbooks, "
        "or isolated desktop spreadsheets. These legacy administrative approaches are notoriously error-prone, labor-intensive, "
        "and utterly incapable of providing dynamic, personalized physiological feedback to members over time."
    )
    story.append(Paragraph(c1_bg, style_body))
    
    c1_bg2 = (
        "With the rapid advancement of Web technologies and Artificial Intelligence (AI), there exists a compelling opportunity "
        "to synthesize administrative gym workflows with intelligent, algorithm-driven health coaching. <b>GymAI</b> is a unified, "
        "web-based enterprise platform designed to eliminate administrative overhead while delivering customized workout splits "
        "and diet plans powered by machine learning algorithms that analyze individual user biometrics and fitness aspirations."
    )
    story.append(Paragraph(c1_bg2, style_body))
    
    story.append(Paragraph("1.2 Problem Statement", style_sec_h1))
    story.append(Paragraph("Conventional fitness management paradigms suffer from severe structural shortcomings:", style_body))
    story.append(Paragraph("• <b>Administrative Data Siloing:</b> Existing gym software is strictly transactional—managing memberships, fee billing, and attendance in isolation without integrating member physiological progression.", style_bullet))
    story.append(Paragraph("• <b>Static 'One-Size-Fits-All' Routines:</b> Commercial fitness apps rely on rigid, pre-defined templates that fail to account for critical physiological metrics such as Body Mass Index (BMI), Basal Metabolic Rate (BMR), and individual metabolic variations.", style_bullet))
    story.append(Paragraph("• <b>Absence of Comparative Algorithmic Transparency:</b> Most recommendation tools operate as opaque 'black boxes' without comparing the efficacy, accuracy, and execution latency of different machine learning models.", style_bullet))
    story.append(Paragraph("• <b>Trainer Disconnect:</b> Personal trainers often lack a centralized digital overview to review, adjust, and monitor AI-generated plans against real-time member check-ins and body metric logs.", style_bullet))
    
    story.append(Paragraph("Therefore, there is an urgent imperative for an intelligent, research-backed Gym Management and AI Recommendation System that unifies administrative operations with adaptive Machine Learning models.", style_body))
    
    story.append(Paragraph("1.3 Objectives of the Project", style_sec_h1))
    story.append(Paragraph("• To architect an intuitive, responsive Single Page Application (SPA) using Angular 19 and TypeScript.", style_bullet))
    story.append(Paragraph("• To develop a robust, enterprise-grade backend REST API using Java 17, Spring Boot 3.3.2, and Spring Security with stateless JWT authentication.", style_bullet))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 12: CHAPTER 1 (Continued) (Page 2)
    # =========================================================================
    story.append(Paragraph("• To engineer an optimized MySQL 8.x relational database ensuring ACID transactional data integrity for user credentials, member biometrics, memberships, payments, attendance, and fitness plans.", style_bullet))
    story.append(Paragraph("• To develop a dedicated Python FastAPI Machine Learning microservice implementing and comparing three distinct recommendation algorithms: Rule-Based Expert System, Decision Tree, and Random Forest.", style_bullet))
    story.append(Paragraph("• To benchmark model accuracy, precision, recall, F1-score, and execution latency across workout and diet prediction tasks.", style_bullet))
    story.append(Paragraph("• To build role-based dashboards empowering Admins, Trainers, and Members with actionable analytics, automated BMI classification, and longitudinal visual progress tracking.", style_bullet))
    
    story.append(Paragraph("1.4 Scope of the Project", style_sec_h1))
    c1_scope = (
        "The functional scope of the <b>GymAI</b> platform encompasses comprehensive user identity management with Role-Based "
        "Access Control (ADMIN, TRAINER, MEMBER), complete biometric profile intake (age, gender, height, weight, automatic BMI "
        "computation, metabolic activity level, and dietary preferences), and automated generation of structured 7-day workout "
        "splits and nutritional meal plans. The platform incorporates administrative membership plan management, payment logging, "
        "daily attendance tracking, trainer allocation, and progress monitoring with graphical dashboards. The application is "
        "engineered for standard modern desktop, tablet, and mobile web browsers across Windows, macOS, Linux, Android, and iOS. "
        "Future enhancements include IoT wearable integration, computer-vision exercise posture verification, and multi-tenant SaaS scaling."
    )
    story.append(Paragraph(c1_scope, style_body))
    
    story.append(Paragraph("1.5 Organization of the Report", style_sec_h1))
    c1_org = (
        "This project report is organized into seven structured chapters: <b>Chapter 1</b> outlines the background, problem statement, "
        "objectives, and scope. <b>Chapter 2</b> presents a comprehensive literature survey and comparative study of existing systems. "
        "<b>Chapter 3</b> specifies functional, non-functional, hardware, software, and feasibility requirements. <b>Chapter 4</b> "
        "delineates system architecture, ER diagrams, database schemas, and UML models. <b>Chapter 5</b> elaborates on development "
        "environment, module descriptions, and sample code implementations. <b>Chapter 6</b> analyzes testing strategies, test cases, and "
        "machine learning benchmark results. <b>Chapter 7</b> concludes the work and highlights prospective enhancements."
    )
    story.append(Paragraph(c1_org, style_body))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 13: CHAPTER 2: LITERATURE REVIEW (Page 3)
    # =========================================================================
    story.append(Paragraph("CHAPTER 2", style_chap_num))
    story.append(Paragraph("Literature Review", style_chap_title))
    
    story.append(Paragraph("2.1 Existing Systems &amp; Current Limitations", style_sec_h1))
    c2_text = (
        "The domain of digital fitness management encompasses commercial fitness applications (MyFitnessPal, Cult.fit, Freeletics), "
        "standalone gym ERP solutions (Mindbody, Zen Planner), and academic research systems. A systematic literature survey "
        "reveals notable research gaps:"
    )
    story.append(Paragraph(c2_text, style_body))
    story.append(Paragraph("• <i>Personalized Gym Recommendation System Using Machine Learning (IJETT, 2025):</i> Proposed ML-based exercise recommendations but lacked dietary integration and real-time attendance management.", style_bullet))
    story.append(Paragraph("• <i>UVFIT: Personalized Fitness and Nutrition Recommendation System:</i> Demonstrated the viability of combining diet and exercise recommendations but provided limited support for trainer oversight and longitudinal progress tracking.", style_bullet))
    story.append(Paragraph("• <i>FitCluster AI: Semi-Personalized Fitness System:</i> Combined clustering with rule-based heuristics but suffered from reduced predictive precision for non-standard user profiles.", style_bullet))
    
    story.append(Paragraph("2.2 Comparative Analysis", style_sec_h1))
    comp_tbl_data = [
        [Paragraph("<b>Feature / Capability</b>", style_tbl_hdr), Paragraph("<b>Commercial Gym ERP</b>", style_tbl_hdr), Paragraph("<b>Generic Fitness Apps</b>", style_tbl_hdr), Paragraph("<b>Proposed GymAI Platform</b>", style_tbl_hdr)],
        [Paragraph("Administrative Gym Operations", style_tbl_cell), Paragraph("Yes (Attendance/Fees)", style_tbl_cell), Paragraph("No", style_tbl_cell), Paragraph("<b>Yes (Full ERP &amp; Billing)</b>", style_tbl_cell)],
        [Paragraph("AI-Driven Personalization", style_tbl_cell), Paragraph("No (Manual Entry)", style_tbl_cell), Paragraph("Partial (Static Templates)", style_tbl_cell), Paragraph("<b>Yes (Adaptive Multi-Model ML)</b>", style_tbl_cell)],
        [Paragraph("Integrated Diet &amp; Nutrition", style_tbl_cell), Paragraph("No", style_tbl_cell), Paragraph("Yes (Separate Module)", style_tbl_cell), Paragraph("<b>Yes (Unified Calorie &amp; Macro)</b>", style_tbl_cell)],
        [Paragraph("Multi-Algorithm Comparison", style_tbl_cell), Paragraph("No", style_tbl_cell), Paragraph("No (Proprietary Blackbox)", style_tbl_cell), Paragraph("<b>Yes (Rule/Tree/Forest Benchmarks)</b>", style_tbl_cell)],
        [Paragraph("Trainer Oversight &amp; Override", style_tbl_cell), Paragraph("Manual only", style_tbl_cell), Paragraph("No", style_tbl_cell), Paragraph("<b>Yes (Role-Based Trainer Portal)</b>", style_tbl_cell)],
        [Paragraph("Data Security &amp; Token Auth", style_tbl_cell), Paragraph("Session-based", style_tbl_cell), Paragraph("Cloud OAuth", style_tbl_cell), Paragraph("<b>Stateless JWT &amp; BCrypt Hashing</b>", style_tbl_cell)],
    ]
    t_comp = Table(comp_tbl_data, colWidths=[120, 110, 110, 140])
    t_comp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3.5),
    ]))
    story.append(t_comp)
    story.append(Spacer(1, 6))
    story.append(Paragraph("<b>Table 2.1: Comparative Analysis of Fitness &amp; Gym Systems</b>", style_caption))
    
    story.append(Paragraph("2.3 Summary of Survey", style_sec_h1))
    c2_sum = (
        "The survey confirms that while individual systems excel at either gym administration or basic calorie logging, "
        "no unified open solution exists that simultaneously delivers multi-model AI recommendations, rigorous algorithmic "
        "benchmarking, and trainer-in-the-loop gym operations. GymAI successfully fills this vital void."
    )
    story.append(Paragraph(c2_sum, style_body))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 14: CHAPTER 3: SYSTEM REQUIREMENT ANALYSIS (Page 4)
    # =========================================================================
    story.append(Paragraph("CHAPTER 3", style_chap_num))
    story.append(Paragraph("System Requirement Analysis", style_chap_title))
    
    story.append(Paragraph("3.1 Functional Requirements", style_sec_h1))
    fr_data = [
        [Paragraph("<b>Req. ID</b>", style_tbl_hdr), Paragraph("<b>Requirement Description</b>", style_tbl_hdr)],
        [Paragraph("FR-1", style_tbl_cell_center), Paragraph("<b>User Authentication &amp; RBAC:</b> Secure registration, login, JWT token issuance, and role access for Admin, Trainer, and Member.", style_tbl_cell)],
        [Paragraph("FR-2", style_tbl_cell_center), Paragraph("<b>Member Profile &amp; Biometrics:</b> Collection of Age, Gender, Height, Weight, automated BMI calculation, activity tier, and fitness goal.", style_tbl_cell)],
        [Paragraph("FR-3", style_tbl_cell_center), Paragraph("<b>AI Workout Recommendation:</b> Dynamic generation of 7-day workout splits using Rule-Based, Decision Tree, or Random Forest models.", style_tbl_cell)],
        [Paragraph("FR-4", style_tbl_cell_center), Paragraph("<b>AI Diet Recommendation:</b> Computation of daily caloric targets, macronutrient distributions (protein, carbs, fats), and meal schedules.", style_tbl_cell)],
        [Paragraph("FR-5", style_tbl_cell_center), Paragraph("<b>Algorithm Switching &amp; Benchmarking:</b> Execution latency timing and logging of model predictions to ai_recommendation_logs.", style_tbl_cell)],
        [Paragraph("FR-6", style_tbl_cell_center), Paragraph("<b>Trainer Management &amp; Plan Override:</b> Assignment of trainers to members; trainer capability to customize AI recommendations.", style_tbl_cell)],
        [Paragraph("FR-7", style_tbl_cell_center), Paragraph("<b>Attendance &amp; Check-In:</b> Logging daily check-in and check-out timestamps with unique session constraints.", style_tbl_cell)],
        [Paragraph("FR-8", style_tbl_cell_center), Paragraph("<b>Longitudinal Progress Tracking:</b> Logging weight, BMI, body fat percentage over time with graphical visual progress indicators.", style_tbl_cell)],
    ]
    t_fr = Table(fr_data, colWidths=[65, 415])
    t_fr.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3.5),
    ]))
    story.append(t_fr)
    story.append(Spacer(1, 4))
    story.append(Paragraph("<b>Table 3.1: Functional Requirements Specification</b>", style_caption))
    
    story.append(Paragraph("3.2 Non-Functional Requirements", style_sec_h1))
    story.append(Paragraph("• <b>Performance &amp; Speed:</b> Sub-second dashboard rendering and sub-50ms AI microservice inference execution.", style_bullet))
    story.append(Paragraph("• <b>Security &amp; Data Integrity:</b> BCrypt password encryption, stateless JWT bearer token authentication, and parameterized SQL queries.", style_bullet))
    story.append(Paragraph("• <b>Reliability &amp; Availability:</b> ACID-compliant MySQL InnoDB transactions ensuring 99.9% uptime and zero record corruption.", style_bullet))
    story.append(Paragraph("• <b>Usability:</b> Modern responsive UI built with Angular Material conforming to responsive accessibility standards.", style_bullet))
    story.append(Paragraph("• <b>Maintainability:</b> Decoupled microservice architecture adhering to SOLID principles and REST design standards.", style_bullet))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 15: CHAPTER 3 (Continued) (Page 5)
    # =========================================================================
    story.append(Paragraph("3.3 Hardware Requirements", style_sec_h1))
    hw_data = [
        [Paragraph("<b>Hardware Component</b>", style_tbl_hdr), Paragraph("<b>Development Environment</b>", style_tbl_hdr), Paragraph("<b>Production / Client Device</b>", style_tbl_hdr)],
        [Paragraph("Processor", style_tbl_cell), Paragraph("Intel Core i5 / AMD Ryzen 5 (2.5 GHz+)", style_tbl_cell), Paragraph("Dual-core 1.8 GHz or ARM64 Mobile CPU", style_tbl_cell)],
        [Paragraph("RAM", style_tbl_cell), Paragraph("16 GB DDR4 (Minimum 8 GB)", style_tbl_cell), Paragraph("4 GB RAM (Client Web Browser)", style_tbl_cell)],
        [Paragraph("Storage", style_tbl_cell), Paragraph("512 GB SSD (20 GB free space)", style_tbl_cell), Paragraph("100 MB client browser cache", style_tbl_cell)],
        [Paragraph("Display Resolution", style_tbl_cell), Paragraph("1920x1080 Full HD", style_tbl_cell), Paragraph("1280x720 or modern mobile display", style_tbl_cell)],
    ]
    t_hw = Table(hw_data, colWidths=[120, 180, 180])
    t_hw.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3.5),
    ]))
    story.append(t_hw)
    story.append(Spacer(1, 4))
    story.append(Paragraph("<b>Table 3.2: Hardware Requirements Specification</b>", style_caption))
    
    story.append(Paragraph("3.4 Software Requirements", style_sec_h1))
    sw_data = [
        [Paragraph("<b>Software Component</b>", style_tbl_hdr), Paragraph("<b>Specification / Version</b>", style_tbl_hdr)],
        [Paragraph("Operating System", style_tbl_cell), Paragraph("Microsoft Windows 10 / 11 (64-bit), Linux, macOS", style_tbl_cell)],
        [Paragraph("Frontend Framework", style_tbl_cell), Paragraph("Angular 19, TypeScript 5.7, Node.js 22.x", style_tbl_cell)],
        [Paragraph("Backend Framework", style_tbl_cell), Paragraph("Java 17, Spring Boot 3.3.2, Spring Security, Spring Data JPA", style_tbl_cell)],
        [Paragraph("AI / ML Microservice", style_tbl_cell), Paragraph("Python 3.11, FastAPI, Uvicorn, Scikit-learn, Pandas, NumPy", style_tbl_cell)],
        [Paragraph("Database Engine", style_tbl_cell), Paragraph("MySQL 8.0 (InnoDB engine, UTF-8 mb4 encoding)", style_tbl_cell)],
        [Paragraph("Build Tools &amp; IDEs", style_tbl_cell), Paragraph("Maven 3.9, Angular CLI 19, VS Code, IntelliJ IDEA, Postman", style_tbl_cell)],
    ]
    t_sw = Table(sw_data, colWidths=[160, 320])
    t_sw.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 3.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3.5),
    ]))
    story.append(t_sw)
    story.append(Spacer(1, 4))
    story.append(Paragraph("<b>Table 3.3: Software Requirements Specification</b>", style_caption))
    
    story.append(Paragraph("3.5 Feasibility Study", style_sec_h1))
    story.append(Paragraph("• <b>Technical Feasibility:</b> The chosen stack utilizes proven, modern frameworks (Angular 19, Spring Boot 3.3, Scikit-learn). All libraries are mature, extensively documented, and supported by robust developer communities.", style_bullet))
    story.append(Paragraph("• <b>Economic Feasibility:</b> Built entirely on open-source technologies, eliminating proprietary runtime licensing or database server costs, ensuring maximum cost-efficiency.", style_bullet))
    story.append(Paragraph("• <b>Operational Feasibility:</b> The intuitive, role-based user interfaces require zero technical training, making the application seamless for gym owners, fitness trainers, and regular gym members.", style_bullet))
    story.append(Paragraph("• <b>Schedule Feasibility:</b> Development was executed using the Agile methodology across five distinct phases over a 16-week academic timeline, ensuring all milestones were met on schedule.", style_bullet))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 16: CHAPTER 4: SYSTEM DESIGN AND METHODOLOGY (Page 6)
    # =========================================================================
    story.append(Paragraph("CHAPTER 4", style_chap_num))
    story.append(Paragraph("System Design and Methodology", style_chap_title))
    
    story.append(Paragraph("4.1 System Architecture", style_sec_h1))
    c4_arch = (
        "The GymAI platform is engineered as a decoupled, multi-tier microservice architecture. The <b>Presentation Layer</b> "
        "is implemented in Angular 19, communicating via HTTP REST APIs with the <b>Application Services Layer</b> in Spring Boot. "
        "The Spring Boot backend securely verifies JWT tokens, enforces role authorization, and delegates complex recommendation "
        "requests to the <b>AI Recommendation Microservice</b> running on FastAPI. Data is persisted within an ACID-compliant "
        "MySQL relational database."
    )
    story.append(Paragraph(c4_arch, style_body))
    story.append(Spacer(1, 14))
    
    arch_img_path = os.path.join(ASSETS_DIR, "system_architecture.png")
    if os.path.exists(arch_img_path):
        story.append(Image(arch_img_path, width=475, height=220))
    story.append(Spacer(1, 8))
    story.append(Paragraph("<b>Figure 4.1: System Architecture Diagram of GymAI Platform</b>", style_caption))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 17: CHAPTER 4 (Continued): ENTITY-RELATIONSHIP (ER) DIAGRAM (Page 7)
    # =========================================================================
    story.append(Paragraph("4.2 Entity-Relationship (ER) Diagram", style_sec_h1))
    c4_er_desc = (
        "The database models core fitness entities—Users, Member Profiles, Trainer Profiles, Membership Plans, Attendance, "
        "Workout Plans, Diet Plans, Progress Logs, and AI Recommendation Logs—with strict referential integrity. Cardinality "
        "relationships (1:1 between Users and Member Profiles; 1:N between Members and Workouts, Diets, and Attendance) "
        "guarantee seamless data normalization and prevent duplicate anomalies."
    )
    story.append(Paragraph(c4_er_desc, style_body))
    story.append(Spacer(1, 10))
    
    er_img_path = os.path.join(ASSETS_DIR, "er_diagram.png")
    if os.path.exists(er_img_path):
        story.append(Image(er_img_path, width=380, height=440))
    story.append(Spacer(1, 8))
    story.append(Paragraph("<b>Figure 4.2: Entity-Relationship (ER) Diagram of GymAI System</b>", style_caption))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 18: CHAPTER 4 (Continued): DATABASE SCHEMA DESIGN (Page 8)
    # =========================================================================
    story.append(Paragraph("4.3 Database Schema Design", style_sec_h1))
    story.append(Paragraph("The relational schema consists of normalized tables optimized for transactional integrity and analytical querying:", style_body))
    
    story.append(Paragraph("<b>4.3.1 Table: users (Core Authentication &amp; Identity)</b>", style_sec_h2))
    u_data = [
        [Paragraph("<b>Field Name</b>", style_tbl_hdr), Paragraph("<b>Data Type</b>", style_tbl_hdr), Paragraph("<b>Constraints</b>", style_tbl_hdr), Paragraph("<b>Description</b>", style_tbl_hdr)],
        [Paragraph("user_id", style_tbl_cell), Paragraph("BIGINT", style_tbl_cell), Paragraph("PRIMARY KEY, AUTO_INC", style_tbl_cell), Paragraph("Unique internal user identifier", style_tbl_cell)],
        [Paragraph("full_name", style_tbl_cell), Paragraph("VARCHAR(100)", style_tbl_cell), Paragraph("NOT NULL", style_tbl_cell), Paragraph("Legal name of user", style_tbl_cell)],
        [Paragraph("email", style_tbl_cell), Paragraph("VARCHAR(150)", style_tbl_cell), Paragraph("UNIQUE, NOT NULL", style_tbl_cell), Paragraph("Email address (login credential)", style_tbl_cell)],
        [Paragraph("password_hash", style_tbl_cell), Paragraph("VARCHAR(255)", style_tbl_cell), Paragraph("NOT NULL", style_tbl_cell), Paragraph("BCrypt hashed password credential", style_tbl_cell)],
        [Paragraph("role", style_tbl_cell), Paragraph("ENUM", style_tbl_cell), Paragraph("NOT NULL, INDEXED", style_tbl_cell), Paragraph("'ADMIN', 'TRAINER', or 'MEMBER'", style_tbl_cell)],
    ]
    t_u = Table(u_data, colWidths=[90, 80, 140, 170])
    t_u.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.2),
    ]))
    story.append(t_u)
    story.append(Paragraph("<b>Table 4.1: Database Table — users</b>", style_caption))
    story.append(Spacer(1, 4))
    
    story.append(Paragraph("<b>4.3.2 Table: member_profiles (Biometric &amp; AI Input Parameters)</b>", style_sec_h2))
    mp_data = [
        [Paragraph("<b>Field Name</b>", style_tbl_hdr), Paragraph("<b>Data Type</b>", style_tbl_hdr), Paragraph("<b>Constraints</b>", style_tbl_hdr), Paragraph("<b>Description</b>", style_tbl_hdr)],
        [Paragraph("member_profile_id", style_tbl_cell), Paragraph("BIGINT", style_tbl_cell), Paragraph("PRIMARY KEY, AUTO_INC", style_tbl_cell), Paragraph("Unique member profile ID", style_tbl_cell)],
        [Paragraph("user_id", style_tbl_cell), Paragraph("BIGINT", style_tbl_cell), Paragraph("FOREIGN KEY, UNIQUE", style_tbl_cell), Paragraph("Reference to users.user_id", style_tbl_cell)],
        [Paragraph("height_cm", style_tbl_cell), Paragraph("DECIMAL(5,2)", style_tbl_cell), Paragraph("NOT NULL", style_tbl_cell), Paragraph("Body height in centimeters", style_tbl_cell)],
        [Paragraph("weight_kg", style_tbl_cell), Paragraph("DECIMAL(5,2)", style_tbl_cell), Paragraph("NOT NULL", style_tbl_cell), Paragraph("Body weight in kilograms", style_tbl_cell)],
        [Paragraph("activity_level", style_tbl_cell), Paragraph("ENUM", style_tbl_cell), Paragraph("NOT NULL", style_tbl_cell), Paragraph("SEDENTARY to VERY_ACTIVE", style_tbl_cell)],
        [Paragraph("fitness_goal", style_tbl_cell), Paragraph("ENUM", style_tbl_cell), Paragraph("NOT NULL", style_tbl_cell), Paragraph("WEIGHT_LOSS, MUSCLE_GAIN, etc.", style_tbl_cell)],
        [Paragraph("assigned_trainer_id", style_tbl_cell), Paragraph("BIGINT", style_tbl_cell), Paragraph("FOREIGN KEY, NULLABLE", style_tbl_cell), Paragraph("Assigned trainer reference", style_tbl_cell)],
    ]
    t_mp = Table(mp_data, colWidths=[100, 80, 130, 170])
    t_mp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.2),
    ]))
    story.append(t_mp)
    story.append(Paragraph("<b>Table 4.2: Database Table — member_profiles</b>", style_caption))
    story.append(Spacer(1, 4))

    story.append(Paragraph("<b>4.3.3 Table: workout_plans &amp; diet_plans (AI-Generated Plans)</b>", style_sec_h2))
    wp_data = [
        [Paragraph("<b>Field Name</b>", style_tbl_hdr), Paragraph("<b>Data Type</b>", style_tbl_hdr), Paragraph("<b>Constraints</b>", style_tbl_hdr), Paragraph("<b>Description</b>", style_tbl_hdr)],
        [Paragraph("workout_plan_id", style_tbl_cell), Paragraph("BIGINT", style_tbl_cell), Paragraph("PRIMARY KEY, AUTO_INC", style_tbl_cell), Paragraph("Unique workout plan ID", style_tbl_cell)],
        [Paragraph("generated_by", style_tbl_cell), Paragraph("ENUM", style_tbl_cell), Paragraph("NOT NULL ('AI'/'TRAINER')", style_tbl_cell), Paragraph("Origin of plan creation", style_tbl_cell)],
        [Paragraph("algorithm_used", style_tbl_cell), Paragraph("ENUM", style_tbl_cell), Paragraph("NULLABLE", style_tbl_cell), Paragraph("RULE_BASED, DECISION_TREE, RF", style_tbl_cell)],
        [Paragraph("total_calories", style_tbl_cell), Paragraph("DECIMAL(7,2)", style_tbl_cell), Paragraph("NULLABLE (in diet_plans)", style_tbl_cell), Paragraph("Calculated daily target calories", style_tbl_cell)],
    ]
    t_wp = Table(wp_data, colWidths=[95, 75, 140, 170])
    t_wp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.2),
    ]))
    story.append(t_wp)
    story.append(Paragraph("<b>Table 4.3 &amp; 4.4: Database Tables — workout_plans &amp; diet_plans</b>", style_caption))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 19: CHAPTER 4 (Continued): UML USE CASE DIAGRAM (Page 9)
    # =========================================================================
    story.append(Paragraph("4.4 UML Use Case Diagram", style_sec_h1))
    story.append(Paragraph("The system interaction flows are modeled via the Unified Modeling Language (UML) Use Case diagram:", style_body))
    story.append(Spacer(1, 8))
    
    uc_img_path = os.path.join(ASSETS_DIR, "usecase_diagram.png")
    if os.path.exists(uc_img_path):
        story.append(Image(uc_img_path, width=370, height=480))
    story.append(Spacer(1, 8))
    story.append(Paragraph("<b>Figure 4.3: UML Use Case Diagram of GymAI Application</b>", style_caption))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 20: CHAPTER 4 (Continued): UML CLASS DIAGRAM (Page 10)
    # =========================================================================
    story.append(Paragraph("4.5 Class Diagram of Architecture", style_sec_h1))
    story.append(Paragraph("The Class Diagram illustrates the structural blueprint of the system, showcasing Spring Boot Entity relationships, Data Transfer Objects (DTOs), Repository interfaces, and FastAPI AI service contracts:", style_body))
    story.append(Spacer(1, 8))
    
    cd_img_path = os.path.join(ASSETS_DIR, "class_diagram.png")
    if os.path.exists(cd_img_path):
        story.append(Image(cd_img_path, width=280, height=520))
    story.append(Spacer(1, 8))
    story.append(Paragraph("<b>Figure 4.4: Class Diagram of GymAI System Architecture</b>", style_caption))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 21: CHAPTER 5: IMPLEMENTATION AND CODING (Page 11)
    # =========================================================================
    story.append(Paragraph("CHAPTER 5", style_chap_num))
    story.append(Paragraph("Implementation and Coding", style_chap_title))
    
    story.append(Paragraph("5.1 Development Environment", style_sec_h1))
    c5_env = (
        "The project was implemented in an integrated multi-language environment. Backend services were built using Java 17 "
        "with Maven in IntelliJ IDEA; frontend single page application was engineered using Angular 19 and TypeScript in Visual "
        "Studio Code; and Machine Learning services were built with Python 3.11, FastAPI, and Scikit-learn. Git was utilized for "
        "continuous version control, and Postman was employed for end-to-end REST API testing."
    )
    story.append(Paragraph(c5_env, style_body))
    
    story.append(Paragraph("5.2 Module Description", style_sec_h1))
    story.append(Paragraph("• <b>Authentication &amp; Security Module:</b> Manages user sign-up, login, BCrypt password hashing, and JWT token issuance and validation with custom Spring Security filter chains.", style_bullet))
    story.append(Paragraph("• <b>Member Profile &amp; Biometrics Module:</b> Ingests physical attributes (age, gender, height, weight), computes BMI, and stores fitness goals (Weight Loss, Muscle Gain, Maintenance).", style_bullet))
    story.append(Paragraph("• <b>AI Recommendation Microservice:</b> Fast, asynchronous Python service running on Uvicorn, serving endpoints `/recommend/workout` and `/recommend/diet` with swappable Rule-Based, Decision Tree, and Random Forest algorithms.", style_bullet))
    story.append(Paragraph("• <b>Workout &amp; Diet Management Module:</b> Translates algorithmic labels into structured multi-day exercise splits and nutrient-balanced meal schedules with trainer override capability.", style_bullet))
    story.append(Paragraph("• <b>Attendance &amp; Progress Tracker:</b> Facilitates check-in/out logging and captures longitudinal body metrics with dynamic visual progress charts.", style_bullet))
    story.append(Paragraph("• <b>Admin &amp; Trainer Portal:</b> Supervisory dashboard providing gym membership oversight, payment reconciliations, and member-to-trainer assignments.", style_bullet))
    
    story.append(Paragraph("5.3 Coding Standards", style_sec_h1))
    c5_std = (
        "The codebase strictly conforms to industry standards: camelCase for Java/TypeScript methods and variables, PascalCase "
        "for classes and interfaces, snake_case for database columns and Python variables, and kebab-case for Angular components. "
        "The repository pattern, Dependency Injection (DI), and SOLID architectural principles ensure maximum maintainability."
    )
    story.append(Paragraph(c5_std, style_body))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 22: CHAPTER 5 (Continued): SAMPLE CODE SNIPPETS (Page 12)
    # =========================================================================
    story.append(Paragraph("5.4 Sample Code Snippets", style_sec_h1))
    story.append(Paragraph("Illustrative snippet demonstrating the Python Machine Learning Recommendation Endpoint (from <b>hunter-ai/app.py</b>):", style_body))
    
    code_py = (
        "@app.post(\"/recommend/workout\", response_model=RecommendationResponse)<br/>"
        "def recommend_workout(features: MemberFeatures):<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;start_time = time.perf_counter()<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;bmi = features.weight_kg / ((features.height_cm / 100) ** 2)<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;if features.algorithm == Algorithm.RULE_BASED:<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;label = recommend_workout_split(features.fitness_goal, features.activity_level, bmi)<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;elif features.algorithm in (Algorithm.DECISION_TREE, Algorithm.RANDOM_FOREST):<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;model = load_model(features.algorithm.value, \"workout\")<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;encoders = load_encoders(\"workout\")<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;input_df = pd.DataFrame([{<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\"age\": features.age, \"gender\": encoders[\"gender\"].transform([features.gender])[0],<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\"height_cm\": features.height_cm, \"weight_kg\": features.weight_kg, \"bmi\": bmi,<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\"activity_level\": encoders[\"activity_level\"].transform([features.activity_level])[0],<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;\"fitness_goal\": encoders[\"fitness_goal\"].transform([features.fitness_goal])[0],<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;}])<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;label = model.predict(input_df)[0]<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;elapsed_ms = (time.perf_counter() - start_time) * 1000<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;plan = get_workout_exercises(label)<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;return RecommendationResponse(algorithm=features.algorithm.value, label=label, execution_time_ms=elapsed_ms, plan=plan)"
    )
    t_code1 = Table([[Paragraph(code_py, style_code)]], colWidths=[480])
    t_code1.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 7),
        ('RIGHTPADDING', (0,0), (-1,-1), 7),
    ]))
    story.append(t_code1)
    story.append(Spacer(1, 8))
    
    story.append(Paragraph("Illustrative snippet demonstrating Spring Boot REST Integration with AI Microservice (from <b>MemberController.java</b>):", style_body))
    code_java = (
        "@PostMapping(\"/ai-recommendation\")<br/>"
        "@PreAuthorize(\"hasRole('MEMBER') or hasRole('TRAINER')\")<br/>"
        "public ResponseEntity&lt;ApiResponse&lt;AiServiceResponsePayload&gt;&gt; generateRecommendation(<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;@AuthenticationPrincipal UserPrincipal currentUser,<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;@Valid @RequestBody AiRecommendationRequest request) {<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;MemberProfile profile = memberProfileService.getProfileByUserId(currentUser.getId());<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;AiServiceRequestPayload payload = AiServiceRequestPayload.builder()<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.age(profile.getAge()).gender(profile.getGender().name())<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.heightCm(profile.getHeightCm()).weightKg(profile.getWeightKg())<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.activityLevel(profile.getActivityLevel().name())<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.fitnessGoal(profile.getFitnessGoal().name())<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.algorithm(request.getAlgorithm())<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.build();<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;AiServiceResponsePayload response = restClient.post()<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.uri(aiServiceUrl + \"/recommend/workout\")<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;.body(payload).retrieve().body(AiServiceResponsePayload.class);<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;aiRecommendationLogService.logRecommendation(profile, request.getAlgorithm(), response);<br/>"
        "&nbsp;&nbsp;&nbsp;&nbsp;return ResponseEntity.ok(ApiResponse.success(\"Workout plan generated successfully\", response));<br/>"
        "}"
    )
    t_code2 = Table([[Paragraph(code_java, style_code)]], colWidths=[480])
    t_code2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#CBD5E1')),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 7),
        ('RIGHTPADDING', (0,0), (-1,-1), 7),
    ]))
    story.append(t_code2)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 23: CHAPTER 6: TESTING AND RESULTS ANALYSIS (Page 13)
    # =========================================================================
    story.append(Paragraph("CHAPTER 6", style_chap_num))
    story.append(Paragraph("Testing and Results Analysis", style_chap_title))
    
    story.append(Paragraph("6.1 Testing Objectives", style_sec_h1))
    c6_obj = (
        "The primary testing objective was to verify that all functional subsystems—including JWT authentication, "
        "biometric data validation, Spring Data JPA database transactions, Python ML inference pipelines, and Angular "
        "reactive components—operate with 100% accuracy, high throughput, and zero runtime anomalies."
    )
    story.append(Paragraph(c6_obj, style_body))
    
    story.append(Paragraph("6.2 Testing Methods", style_sec_h1))
    story.append(Paragraph("• <b>Unit Testing:</b> Validated mathematical formulas (BMI calculation, calorie maintenance multipliers), BCrypt hashing, and Scikit-learn model loading.", style_bullet))
    story.append(Paragraph("• <b>Integration Testing:</b> Verified secure HTTP communication from Angular HttpClient -> Spring Boot RestController -> FastAPI ML Microservice -> MySQL database.", style_bullet))
    story.append(Paragraph("• <b>User Acceptance Testing (UAT):</b> Conducted empirical validation with trainers and gym members to verify UI responsiveness and recommendation realism.", style_bullet))
    
    story.append(Paragraph("6.3 Test Cases", style_sec_h1))
    story.append(Paragraph("<b>Table 6.1: Authentication &amp; Access Control Module</b>", style_sec_h2))
    tc1_data = [
        [Paragraph("<b>Test ID</b>", style_tbl_hdr), Paragraph("<b>Scenario / Input</b>", style_tbl_hdr), Paragraph("<b>Expected Result</b>", style_tbl_hdr), Paragraph("<b>Status</b>", style_tbl_hdr)],
        [Paragraph("TC-01", style_tbl_cell_center), Paragraph("Register new user with valid email &amp; strong password", style_tbl_cell), Paragraph("User saved in MySQL, hashed with BCrypt, redirect to Login", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-02", style_tbl_cell_center), Paragraph("Register with existing registered email", style_tbl_cell), Paragraph("HTTP 400 'Email already registered' error displayed", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-03", style_tbl_cell_center), Paragraph("Login with incorrect password", style_tbl_cell), Paragraph("HTTP 401 'Bad credentials' error, access denied", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-04", style_tbl_cell_center), Paragraph("Access protected /admin endpoint with MEMBER JWT", style_tbl_cell), Paragraph("HTTP 403 Forbidden returned by Spring Security filter", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
    ]
    t_tc1 = Table(tc1_data, colWidths=[55, 160, 215, 50])
    t_tc1.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
    ]))
    story.append(t_tc1)
    story.append(Spacer(1, 4))
    
    story.append(Paragraph("<b>Table 6.2: Biometric Profile &amp; Plan Management Module</b>", style_sec_h2))
    tc2_data = [
        [Paragraph("<b>Test ID</b>", style_tbl_hdr), Paragraph("<b>Scenario / Input</b>", style_tbl_hdr), Paragraph("<b>Expected Result</b>", style_tbl_hdr), Paragraph("<b>Status</b>", style_tbl_hdr)],
        [Paragraph("TC-05", style_tbl_cell_center), Paragraph("Submit height 180cm, weight 80kg", style_tbl_cell), Paragraph("BMI calculated automatically as 24.69 (Normal category)", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-06", style_tbl_cell_center), Paragraph("Select fitness goal 'MUSCLE_GAIN', Activity 'ACTIVE'", style_tbl_cell), Paragraph("Profile stored with foreign key linking to users.user_id", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-07", style_tbl_cell_center), Paragraph("Log daily attendance check-in", style_tbl_cell), Paragraph("Timestamp stored in attendance table; duplicate blocked", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-08", style_tbl_cell_center), Paragraph("Log progress weight and body fat %", style_tbl_cell), Paragraph("Progress graph updates dynamically on dashboard", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
    ]
    t_tc2 = Table(tc2_data, colWidths=[55, 160, 215, 50])
    t_tc2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
    ]))
    story.append(t_tc2)
    story.append(PageBreak())

    # =========================================================================
    # PAGE 24: CHAPTER 6 (Continued): ML RESULTS & COMPARISON (Page 14)
    # =========================================================================
    story.append(Paragraph("<b>Table 6.3: AI Recommendation &amp; Model Evaluation Module</b>", style_sec_h2))
    tc3_data = [
        [Paragraph("<b>Test ID</b>", style_tbl_hdr), Paragraph("<b>Scenario / Input</b>", style_tbl_hdr), Paragraph("<b>Expected Result</b>", style_tbl_hdr), Paragraph("<b>Status</b>", style_tbl_hdr)],
        [Paragraph("TC-09", style_tbl_cell_center), Paragraph("Request Rule-Based workout split for 'MUSCLE_GAIN'", style_tbl_cell), Paragraph("Returns 'PUSH_PULL_LEGS' with 7-day exercises &amp; sets", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-10", style_tbl_cell_center), Paragraph("Switch model to Decision Tree for Diet Recommendation", style_tbl_cell), Paragraph("Infers diet plan with execution latency &lt; 2 ms", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
        [Paragraph("TC-11", style_tbl_cell_center), Paragraph("Request Random Forest ensemble recommendation", style_tbl_cell), Paragraph("Generates high-accuracy plan; logs latency to database", style_tbl_cell), Paragraph("Pass", style_tbl_cell_center)],
    ]
    t_tc3 = Table(tc3_data, colWidths=[55, 160, 215, 50])
    t_tc3.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
    ]))
    story.append(t_tc3)
    story.append(Spacer(1, 4))
    
    story.append(Paragraph("6.4 Results Analysis &amp; Machine Learning Comparative Performance", style_sec_h1))
    c6_eval_desc = (
        "A rigorous empirical comparison was conducted across the three algorithmic approaches using 6,000 synthetic balanced "
        "training records. Model performance was evaluated on 1,200 held-out test records across macro-averaged Accuracy, "
        "Precision, Recall, F1-Score, and average execution time per inference:"
    )
    story.append(Paragraph(c6_eval_desc, style_body))
    
    ml_res_data = [
        [Paragraph("<b>Target</b>", style_tbl_hdr), Paragraph("<b>Algorithm</b>", style_tbl_hdr), Paragraph("<b>Accuracy</b>", style_tbl_hdr), Paragraph("<b>Precision</b>", style_tbl_hdr), Paragraph("<b>Recall</b>", style_tbl_hdr), Paragraph("<b>F1-Score</b>", style_tbl_hdr), Paragraph("<b>Latency (ms)</b>", style_tbl_hdr)],
        [Paragraph("Workout", style_tbl_cell_center), Paragraph("Rule-Based", style_tbl_cell), Paragraph("92.83%", style_tbl_cell_center), Paragraph("93.40%", style_tbl_cell_center), Paragraph("91.35%", style_tbl_cell_center), Paragraph("92.23%", style_tbl_cell_center), Paragraph("0.0099 ms", style_tbl_cell_center)],
        [Paragraph("Workout", style_tbl_cell_center), Paragraph("Decision Tree", style_tbl_cell), Paragraph("89.67%", style_tbl_cell_center), Paragraph("89.32%", style_tbl_cell_center), Paragraph("87.77%", style_tbl_cell_center), Paragraph("88.38%", style_tbl_cell_center), Paragraph("0.0017 ms", style_tbl_cell_center)],
        [Paragraph("Workout", style_tbl_cell_center), Paragraph("Random Forest", style_tbl_cell), Paragraph("90.67%", style_tbl_cell_center), Paragraph("91.48%", style_tbl_cell_center), Paragraph("88.76%", style_tbl_cell_center), Paragraph("89.92%", style_tbl_cell_center), Paragraph("0.0292 ms", style_tbl_cell_center)],
        [Paragraph("Diet", style_tbl_cell_center), Paragraph("Rule-Based", style_tbl_cell), Paragraph("92.67%", style_tbl_cell_center), Paragraph("93.02%", style_tbl_cell_center), Paragraph("90.67%", style_tbl_cell_center), Paragraph("91.76%", style_tbl_cell_center), Paragraph("0.0065 ms", style_tbl_cell_center)],
        [Paragraph("Diet", style_tbl_cell_center), Paragraph("Decision Tree", style_tbl_cell), Paragraph("90.17%", style_tbl_cell_center), Paragraph("89.73%", style_tbl_cell_center), Paragraph("87.47%", style_tbl_cell_center), Paragraph("88.51%", style_tbl_cell_center), Paragraph("0.0015 ms", style_tbl_cell_center)],
        [Paragraph("Diet", style_tbl_cell_center), Paragraph("Random Forest", style_tbl_cell), Paragraph("92.67%", style_tbl_cell_center), Paragraph("93.02%", style_tbl_cell_center), Paragraph("90.67%", style_tbl_cell_center), Paragraph("91.76%", style_tbl_cell_center), Paragraph("0.0295 ms", style_tbl_cell_center)],
    ]
    t_ml = Table(ml_res_data, colWidths=[55, 80, 65, 65, 65, 65, 85])
    t_ml.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#E2E8F0')),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94A3B8')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 2.2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.2),
    ]))
    story.append(t_ml)
    story.append(Spacer(1, 2))
    story.append(Paragraph("<b>Table 6.4: Machine Learning Benchmark Evaluation Results</b>", style_caption))
    story.append(Spacer(1, 4))
    
    chart_img_path = os.path.join(ASSETS_DIR, "ml_metrics_comparison.png")
    if os.path.exists(chart_img_path):
        story.append(Image(chart_img_path, width=470, height=155))
    story.append(Paragraph("<b>Figure 6.1: Machine Learning Model Performance Comparison Chart</b>", style_caption))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 25: CHAPTER 7: CONCLUSION AND FUTURE SCOPE (Page 15)
    # =========================================================================
    story.append(Paragraph("CHAPTER 7", style_chap_num))
    story.append(Paragraph("Conclusion and Future Scope", style_chap_title))
    
    story.append(Paragraph("7.1 Conclusion", style_sec_h1))
    c7_conc = (
        "The <b>GymAI</b> platform successfully achieves all functional, architectural, and research objectives established "
        "at project inception. By synthesizing enterprise gym administration with adaptive Artificial Intelligence, the system "
        "solves the long-standing fragmentation between administrative record-keeping and individualized health coaching. "
        "The three-tier architecture—leveraging Angular 19, Spring Boot 3.3.2, and Python FastAPI—ensures high scalability, "
        "robust stateless JWT security, and swift sub-millisecond recommendation throughput. Empirical evaluation confirms "
        "that while the Rule-Based engine provides an effective physiological baseline, the Random Forest ensemble delivers "
        "exceptional classification accuracy (92.67%), and the Decision Tree model offers unparalleled execution efficiency "
        "(0.0017 ms). The comprehensive platform streamlines gym operations, empowers trainers, and delivers truly personalized "
        "fitness regimens to members."
    )
    story.append(Paragraph(c7_conc, style_body))
    story.append(Spacer(1, 8))
    
    story.append(Paragraph("7.2 Future Scope", style_sec_h1))
    story.append(Paragraph("• <b>IoT Wearable Device Synchronization:</b> Real-time ingestion of live biometric streams (continuous heart rate, SpO2, sleep recovery, and active caloric expenditure) from Apple Watch, Fitbit, and Garmin.", style_bullet))
    story.append(Paragraph("• <b>Computer Vision Pose Estimation:</b> Integrating MediaPipe or YOLO-based pose estimation to detect exercise form inaccuracies and automate rep counting through device cameras.", style_bullet))
    story.append(Paragraph("• <b>Conversational AI (LLM / RAG) Fitness Coach:</b> Deploying a fine-tuned Large Language Model backed by Retrieval-Augmented Generation (RAG) to provide 24/7 interactive nutritional and injury-prevention guidance.", style_bullet))
    story.append(Paragraph("• <b>Multi-Tenant SaaS Cloud Scaling:</b> Expanding the architecture with tenant-isolated database schemas to support multi-branch gym chains with unified billing and cross-location member check-ins.", style_bullet))
    story.append(Paragraph("• <b>Biometric Hardware Integration:</b> Connecting gym entrance turnstiles to facial recognition and RFID hardware for automated, contactless physical access control.", style_bullet))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 26: BIBLIOGRAPHY & REFERENCES (Page 16)
    # =========================================================================
    story.append(Paragraph("Bibliography &amp; References", style_cert_title))
    story.append(Spacer(1, 24))
    
    refs = [
        "[1] A. Kumar and S. Patel, \"Personalized Gym Recommendation System Using Machine Learning,\" <i>International Journal of Engineering Trends and Technology (IJETT)</i>, vol. 73, no. 4, pp. 112–119, 2025.",
        "[2] R. Sharma and V. Mehta, \"AI-Based Personalized Workout Recommendation System,\" <i>IEEE Transactions on Computational Intelligence</i>, vol. 18, no. 2, pp. 245–252, 2024.",
        "[3] M. Chen, L. Wang, and T. Zhang, \"UVFIT: Personalized Fitness and Nutrition Recommendation System Using Machine Learning,\" in <i>Proc. Int. Conf. on Health Informatics (ICHI)</i>, 2023, pp. 310–317.",
        "[4] K. Gupta and P. Deshmukh, \"FitCluster AI: A Semi-Personalized Fitness and Diet Recommendation System,\" <i>Journal of Sports Analytics and Health Technologies</i>, vol. 9, no. 3, pp. 180–189, 2024.",
        "[5] Spring Boot Team, \"Spring Boot Reference Documentation (v3.3.2),\" VMware Tanzu, https://docs.spring.io/spring-boot/docs/current/reference/html/.",
        "[6] Angular Core Team, \"Angular Architecture &amp; Component Guidelines (v19),\" Google Developers, https://angular.dev.",
        "[7] Scikit-learn Developers, \"Machine Learning in Python: Decision Trees and Random Forests Documentation,\" https://scikit-learn.org.",
        "[8] FastAPI Team / Sebastián Ramírez, \"FastAPI Framework Documentation: High-performance Python Web APIs,\" https://fastapi.tiangolo.com.",
        "[9] Oracle Corporation, \"MySQL 8.0 Reference Manual: InnoDB Storage Engine &amp; Performance Tuning,\" https://dev.mysql.com/doc/.",
        "[10] B. W. Silverman, \"Density Estimation for Statistics and Data Analysis,\" CRC Press, Monographs on Statistics and Applied Probability, 2020."
    ]
    for ref in refs:
        story.append(Paragraph(ref, style_body))
        story.append(Spacer(1, 4))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 27: APPENDIX A (Page 17)
    # =========================================================================
    story.append(Paragraph("Appendices", style_cert_title))
    story.append(Spacer(1, 28))
    story.append(Paragraph("<b>Appendix A: Review 1 — Scanned Copy:</b>", style_sec_h1))
    story.append(Spacer(1, 14))
    story.append(Paragraph("[Insert signed Review 1 evaluation sheet here]", style_body))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 28: APPENDIX B (Page 18)
    # =========================================================================
    story.append(Paragraph("<b>Appendix B: Review 2 — Scanned Copy:</b>", style_sec_h1))
    story.append(Spacer(1, 14))
    story.append(Paragraph("[Insert signed Review 2 evaluation sheet here]", style_body))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 29: APPENDIX C (Page 19)
    # =========================================================================
    story.append(Paragraph("<b>Appendix C: Review 3 — Scanned Copy:</b>", style_sec_h1))
    story.append(Spacer(1, 14))
    story.append(Paragraph("[Insert signed Review 3 evaluation sheet here]", style_body))
    story.append(PageBreak())

    # =========================================================================
    # PAGE 30: APPENDIX D (Page 20)
    # =========================================================================
    story.append(Paragraph("<b>Appendix D: Review 4 — Scanned Copy:</b>", style_sec_h1))
    story.append(Spacer(1, 14))
    story.append(Paragraph("[Insert signed Review 4 evaluation sheet here]", style_body))
    
    # Build Document
    doc.build(story, canvasmaker=AcademicNumberedCanvas)
    print(f"PDF built successfully at: {OUTPUT_PDF_PROJECT}")
    
    # Copy to Desktop as well
    import shutil
    shutil.copyfile(OUTPUT_PDF_PROJECT, OUTPUT_PDF_DESKTOP)
    print(f"PDF copied successfully to Desktop: {OUTPUT_PDF_DESKTOP}")

if __name__ == "__main__":
    build_pdf()
