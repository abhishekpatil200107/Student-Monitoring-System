import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, Image as RLImage
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.pdfgen import canvas

assets_dir = r'c:\Consistency\Django\Student-Monitoring-System\docs\extracted_assets'

class AcademicCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(AcademicCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations()
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_decorations(self):
        self.saveState()
        self.setFont('Helvetica', 8)
        self.setFillColor(colors.HexColor('#64748b'))
        
        # Top right header
        self.drawRightString(567, 762, 'SOFTWARE DESIGN PATTERNS | MCA SEMESTER III')
        
        # Bottom center footer
        footer_text = f'Student Monitoring System | Design Report | {self._pageNumber}'
        self.drawCentredString(306, 25, footer_text)
        self.restoreState()

def build_pdf():
    pdf_dest = r'c:\Consistency\Django\Student-Monitoring-System\docs\Student_Monitoring_System_Design_Patterns_Report.pdf'
    os.makedirs(os.path.dirname(pdf_dest), exist_ok=True)

    doc = SimpleDocTemplate(
        pdf_dest,
        pagesize=letter,
        leftMargin=45,
        rightMargin=45,
        topMargin=45,
        bottomMargin=45
    )

    styles = getSampleStyleSheet()

    # Typography styles matching sample
    cover_title_report = ParagraphStyle(
        'CoverTitleReport',
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        alignment=1,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=4
    )

    cover_on = ParagraphStyle(
        'CoverOn',
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        alignment=1,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=6
    )

    cover_main_project = ParagraphStyle(
        'CoverMainProject',
        fontName='Helvetica-Bold',
        fontSize=21,
        leading=26,
        alignment=1,
        textColor=colors.HexColor('#1e3a8a'),
        spaceAfter=8
    )

    cover_sub = ParagraphStyle(
        'CoverSub',
        fontName='Helvetica-Bold',
        fontSize=11.5,
        leading=16,
        alignment=1,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=22
    )

    cover_body = ParagraphStyle(
        'CoverBody',
        fontName='Helvetica',
        fontSize=10,
        leading=15,
        alignment=1,
        textColor=colors.HexColor('#1e293b'),
    )

    cover_body_bold = ParagraphStyle(
        'CoverBodyBold',
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=15,
        alignment=1,
        textColor=colors.HexColor('#0f172a'),
    )

    section_title = ParagraphStyle(
        'SectionTitle',
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor('#1e3a8a'),
        spaceBefore=4,
        spaceAfter=10
    )

    sub_heading = ParagraphStyle(
        'SubHeading',
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14.5,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=8,
        spaceAfter=5
    )

    body_text = ParagraphStyle(
        'ReportBody',
        fontName='Helvetica',
        fontSize=9.0,
        leading=13.5,
        textColor=colors.HexColor('#334155'),
        spaceAfter=7
    )

    bullet_style = ParagraphStyle(
        'ReportBullet',
        parent=body_text,
        leftIndent=14,
        firstLineIndent=-10,
        spaceAfter=3
    )

    caption_style = ParagraphStyle(
        'FigureCaption',
        fontName='Helvetica-Oblique',
        fontSize=8.5,
        leading=12,
        alignment=1,
        textColor=colors.HexColor('#475569'),
        spaceBefore=4,
        spaceAfter=8
    )

    story = []

    # =========================================================================
    # PAGE 1: TITLE / COVER PAGE
    # =========================================================================
    story.append(Spacer(1, 10))
    header_img_path = os.path.join(assets_dir, 'header_logo.png')
    if os.path.exists(header_img_path):
        story.append(RLImage(header_img_path, width=515, height=51.5))
    
    story.append(Spacer(1, 55))
    story.append(Paragraph("PROJECT REPORT", cover_title_report))
    story.append(Paragraph("ON", cover_on))
    story.append(Paragraph("STUDENT MONITORING SYSTEM", cover_main_project))
    story.append(Paragraph("SOFTWARE DESIGN PATTERNS", cover_sub))
    story.append(Spacer(1, 15))

    story.append(Paragraph("Submitted in partial fulfillment of the requirements for", cover_body))
    story.append(Paragraph("the degree of Master of Computer Applications (MCA)", cover_body_bold))
    story.append(Paragraph("Semester III | Academic Year 2026-2027", cover_body))
    story.append(Spacer(1, 40))

    story.append(Paragraph("SUBMITTED BY", cover_body_bold))
    story.append(Spacer(1, 4))
    story.append(Paragraph("Roll No. 21 - Aniket Jadhav", cover_body))
    story.append(Paragraph("Roll No. 34 - Rahul Lengare", cover_body))
    story.append(Paragraph("Roll No. 42 - Abhishek Patil", cover_body))
    story.append(Spacer(1, 35))

    story.append(Paragraph("SUBMITTED TO", cover_body_bold))
    story.append(Spacer(1, 4))
    story.append(Paragraph("Project Guide: Dr. Satyawan Hembade", cover_body_bold))
    story.append(Paragraph("Institute of Management & Entrepreneurship Development, Pune", cover_body))
    story.append(Paragraph("Date of Submission: 20 November 2026", cover_body))

    story.append(PageBreak())

    # =========================================================================
    # PAGE 2: CERTIFICATE
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("CERTIFICATE", section_title))
    story.append(Spacer(1, 10))

    cert_text = (
        "This is to certify that the project report entitled <b>“Student Monitoring System”</b> has been "
        "prepared by the students listed below as part of the Collaborative Assessment in Software Design "
        "Patterns for the Master of Computer Applications (MCA), Semester III programme.<br/><br/>"
        "The report presents an analysis of the project architecture, design issues, SOLID principles, cohesion "
        "and coupling, and a proposed refactoring using creational, structural, and behavioral design patterns."
    )
    story.append(Paragraph(cert_text, body_text))
    story.append(Spacer(1, 35))

    cert_details = (
        "<b>Project Guide:</b> Dr. Satyawan Hembade<br/><br/><br/>"
        "<b>Signature:</b> __________________________________________<br/><br/><br/>"
        "<b>Institute:</b> Institute of Management & Entrepreneurship Development, Pune<br/><br/>"
        "<b>Date:</b> 20 November 2026"
    )
    story.append(Paragraph(cert_details, body_text))

    story.append(PageBreak())

    # =========================================================================
    # PAGE 3: DECLARATION
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("DECLARATION", section_title))
    story.append(Spacer(1, 10))

    decl_text = (
        "We declare that this project report entitled <b>“Student Monitoring System”</b> has been prepared for "
        "academic purposes as part of the Software Design Patterns course. The project analysis is based on the "
        "source code and the assignment brief.<br/><br/>"
        "The refactored UML diagram describes a proposed target design. The Factory, Facade/Adapter, Strategy, "
        "and Observer roles in that diagram are recommendations and implementations for our production Student "
        "Monitoring System codebase."
    )
    story.append(Paragraph(decl_text, body_text))
    story.append(Spacer(1, 20))
    story.append(Paragraph("Student signatures are provided below:", body_text))
    story.append(Spacer(1, 10))

    sig_data = [
        [Paragraph("<b>Roll No.</b>", body_text), Paragraph("<b>Student Name</b>", body_text), Paragraph("<b>Signature</b>", body_text)],
        ["21", "Aniket Jadhav", ""],
        ["34", "Rahul Lengare", ""],
        ["42", "Abhishek Patil", ""]
    ]
    t_sig = Table(sig_data, colWidths=[90, 240, 185], rowHeights=[26, 38, 38, 38])
    t_sig.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('TEXTCOLOR', (0, 0), (-1, -1), colors.HexColor('#0f172a')),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('GRID', (0, 0), (-1, -1), 0.6, colors.HexColor('#cbd5e1')),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 9.5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(t_sig)

    story.append(PageBreak())

    # =========================================================================
    # PAGE 4: CONTENTS
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("CONTENTS", section_title))
    story.append(Spacer(1, 10))

    toc_data = [
        [Paragraph("<b>1.</b>", body_text), Paragraph("<b>Project overview</b>", body_text), Paragraph("<b>5</b>", body_text)],
        [Paragraph("<b>2.</b>", body_text), Paragraph("<b>Design issues and OOP analysis</b>", body_text), Paragraph("<b>6</b>", body_text)],
        [Paragraph("<b>3.</b>", body_text), Paragraph("<b>Before UML class and module diagram</b>", body_text), Paragraph("<b>7</b>", body_text)],
        [Paragraph("<b>4.</b>", body_text), Paragraph("<b>After UML refactored design and patterns</b>", body_text), Paragraph("<b>8</b>", body_text)],
        [Paragraph("<b>5.</b>", body_text), Paragraph("<b>Refactoring improvements and implementation</b>", body_text), Paragraph("<b>9</b>", body_text)],
        [Paragraph("<b>6.</b>", body_text), Paragraph("<b>Refactored Source Code</b>", body_text), Paragraph("<b>10</b>", body_text)],
        [Paragraph("<b>7.</b>", body_text), Paragraph("<b>Conclusion</b>", body_text), Paragraph("<b>12</b>", body_text)],
    ]
    t_toc = Table(toc_data, colWidths=[40, 420, 55], rowHeights=[28]*7)
    t_toc.setStyle(TableStyle([
        ('GRID', (0, 0), (-1, -1), 0.6, colors.HexColor('#cbd5e1')),
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f8fafc')),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ('ALIGN', (2, 0), (2, -1), 'CENTER'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(t_toc)

    story.append(PageBreak())

    # =========================================================================
    # PAGE 5: 1. PROJECT OVERVIEW
    # =========================================================================
    story.append(Paragraph("1. Project overview", section_title))
    
    p1_desc = (
        "The <b>Student Monitoring System</b> is an institutional Academic ERP and real-time live classroom monitoring "
        "platform. The system unites a modern React and Vite single-page application with a high-performance Django REST "
        "Framework backend, relational persistence (SQLite/PostgreSQL), and JWT-based authentication. The platform enforces "
        "strict role-based access control (RBAC) across three primary user types: <b>Students</b>, <b>Faculty</b>, and <b>Administrators</b>.<br/><br/>"
        "Key operational workflows include live lecture conduct with continuous evaluation criteria (interactive quizzes, "
        "coding labs, viva voce, and class engagement), rolling QR attendance verification, daily study diary tracking, and "
        "granular performance dossiers. Strict multi-tenant isolation ensures faculty only access their assigned subjects and classes, "
        "students only access their enrolled cohort, and administrators manage institutional master records."
    )
    story.append(Paragraph(p1_desc, body_text))

    # Actual project screenshot
    live_sc_path = os.path.join(assets_dir, 'live_classroom_screenshot.png')
    if os.path.exists(live_sc_path):
        story.append(RLImage(live_sc_path, width=515, height=140))
        story.append(Paragraph("Figure 0. Student Monitoring System Live Classroom & Continuous Evaluation Interface", caption_style))

    story.append(Paragraph("Project goals and scope", sub_heading))
    story.append(Paragraph("• Enforce strict multi-tenant boundary isolation across departments, classes, subjects, and divisions.", bullet_style))
    story.append(Paragraph("• Provide real-time live classroom monitoring with dynamic criteria evaluation and instant scoring.", bullet_style))
    story.append(Paragraph("• Automate verified attendance logging, daily study diaries, and continuous performance analytics.", bullet_style))
    story.append(Paragraph("• Apply object-oriented design patterns to eliminate monolithic controllers and hardcoded scoring logic.", bullet_style))
    
    story.append(Spacer(1, 2))
    story.append(Paragraph("Current architecture at a glance", sub_heading))

    arch_glance = [
        [Paragraph("<b>Design issue</b>", body_text), Paragraph("<b>Evidence in current design</b>", body_text), Paragraph("<b>Effect</b>", body_text)],
        [
            Paragraph("Scoring algorithms coupled in views", body_text),
            Paragraph("<code>views.py</code> computes participation scores and custom criterion points inline using dictionary keys.", body_text),
            Paragraph("Adding new criteria (e.g. Code Lab or Viva) requires editing existing viewset methods.", body_text)
        ],
        [
            Paragraph("Scattered Lecture Lifecycle Orchestration", body_text),
            Paragraph("<code>LectureViewSet.start_lecture()</code> handles lecture creation, student cohort enrollment, and status closing.", body_text),
            Paragraph("Orchestration logic is duplicated across endpoints; isolated unit testing is hindered.", body_text)
        ],
        [
            Paragraph("Direct Database Coupling in Controllers", body_text),
            Paragraph("ViewSets execute complex queries and atomic updates across <code>LectureStudentActivity</code> directly.", body_text),
            Paragraph("Business rules are tightly bound to DRF HTTP serialization, violating Separation of Concerns.", body_text)
        ],
        [
            Paragraph("Manual Cross-Module Synchronization", body_text),
            Paragraph("Marking attendance upon lecture completion relies on procedural calls spread across controller handlers.", body_text),
            Paragraph("Side effects cannot be extended (e.g. notify absent students) without editing existing views.", body_text)
        ]
    ]
    t_glance = Table(arch_glance, colWidths=[120, 205, 190])
    t_glance.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(t_glance)

    story.append(PageBreak())

    # =========================================================================
    # PAGE 6: 2. DESIGN ISSUES AND OOP ANALYSIS
    # =========================================================================
    story.append(Paragraph("2. Design issues and OOP analysis", section_title))

    oop_intro = (
        "The initial implementation provided complete functional capabilities, but concentrated multiple "
        "responsibilities into controller viewsets. This elevated coupling between HTTP routing, multi-tenant role "
        "scoping, scoring algorithms, and persistence synchronization."
    )
    story.append(Paragraph(oop_intro, body_text))

    oop_table_data = [
        [Paragraph("<b>Design issue</b>", body_text), Paragraph("<b>Evidence in current design</b>", body_text), Paragraph("<b>Effect</b>", body_text)],
        [
            Paragraph("Multiple reasons to change in ViewSets", body_text),
            Paragraph("<code>views.py</code> manages serialization, role scoping, rubric scoring, and attendance logging simultaneously.", body_text),
            Paragraph("Changes to scoring rubrics risk destabilizing core HTTP and permission logic.", body_text)
        ],
        [
            Paragraph("Hardcoded Conditional Scoring Logic", body_text),
            Paragraph("Conditional <code>if/elif</code> statements evaluate whether scores originate from custom JSON or manual participation.", body_text),
            Paragraph("Violates Open/Closed Principle; scaling to multi-criteria rubrics requires recurrent edits.", body_text)
        ],
        [
            Paragraph("Direct Model Dependency in Business Rules", body_text),
            Paragraph("Views instantiate concrete Django models directly rather than programmatically through abstracted interfaces.", body_text),
            Paragraph("Tight coupling hinders unit testing with mock services and complicates schema migrations.", body_text)
        ],
        [
            Paragraph("Synchronous Side Effect Execution", body_text),
            Paragraph("Attendance creation, dossier updates, and lecture state closures execute procedurally within single request loops.", body_text),
            Paragraph("Failure in secondary operations (e.g. logging) can abort the primary lecture lifecycle transaction.", body_text)
        ]
    ]
    t_oop = Table(oop_table_data, colWidths=[120, 205, 190])
    t_oop.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(t_oop)
    story.append(Spacer(1, 8))

    story.append(Paragraph("SOLID, cohesion, and coupling", sub_heading))
    solid_text = (
        "<b>Single Responsibility Principle (SRP):</b> In the initial design, <code>LectureViewSet</code> handled endpoint routing, "
        "faculty authorization checks, lecture creation, student activity population, and criterion score calculation. Refactoring delegates "
        "scoring to dedicated Strategies and orchestration to a Facade.<br/>"
        "<b>Open/Closed Principle (OCP):</b> Introducing a new evaluation criterion (such as a Coding Laboratory or Case Study Rubric) "
        "previously required editing core viewset algorithms. Using a Strategy interface and Factory enables adding new criteria by extension without modifying existing code.<br/>"
        "<b>Dependency Inversion Principle (DIP):</b> Controllers initially imported concrete model managers. The refactored design establishes "
        "abstractions (e.g. <code>IEvaluationStrategy</code>, <code>ILectureObserver</code>) so that high-level business policies remain decoupled from ORM implementation details.<br/>"
        "<b>Cohesion & Coupling:</b> Cohesion is elevated by grouping evaluation logic into cohesive strategies and lifecycle milestones into observers. "
        "Coupling is substantially reduced by eliminating direct inter-module calls through event-driven publishing."
    )
    story.append(Paragraph(solid_text, body_text))

    story.append(Paragraph("OOP improvement direction", sub_heading))
    oop_dir_text = (
        "The proposed refactoring establishes four architectural patterns: (1) <b>Factory Pattern</b> for criteria instantiation, "
        "(2) <b>Strategy Pattern</b> for interchangeable activity scoring algorithms, (3) <b>Facade & Adapter Pattern</b> for unified lecture orchestration "
        "and data normalization, and (4) <b>Observer Pattern</b> for non-blocking lifecycle event dispatch."
    )
    story.append(Paragraph(oop_dir_text, body_text))

    story.append(PageBreak())

    # =========================================================================
    # PAGE 7: 3. BEFORE UML CLASS AND MODULE DIAGRAM
    # =========================================================================
    story.append(Paragraph("3. Before UML class and module diagram", section_title))
    
    uml_before_path = os.path.join(assets_dir, 'uml_before.png')
    if os.path.exists(uml_before_path):
        story.append(RLImage(uml_before_path, width=520, height=250))
    story.append(Paragraph("Figure 1. Dependency view based on the repository modules.", caption_style))
    story.append(Spacer(1, 10))

    story.append(Paragraph("Reading the current design", sub_heading))
    before_desc = (
        "The client application communicates with Django REST Framework endpoints categorized under <code>/api/accounts/</code>, "
        "<code>/api/classroom/</code>, <code>/api/faculty/</code>, <code>/api/students/</code>, <code>/api/subjects/</code>, and <code>/api/attendance/</code>. "
        "In this initial architecture, controller viewsets directly orchestrate business workflows and query models directly.<br/><br/>"
        "For example, starting a live lecture in <code>LectureViewSet</code> directly closes running lectures, instantiates a new <code>Lecture</code> record, "
        "queries enrolled students for the matching department, class, and division, and inserts <code>LectureStudentActivity</code> records sequentially. "
        "Similarly, attendance marking directly updates the database without publishing milestone events.<br/><br/>"
        "While highly effective for rapid prototyping and initial deployment, this tight coupling creates architectural friction as new evaluation criteria, "
        "automated notification channels, and multi-faceted grading rubrics are introduced. The absence of formal service abstractions makes it difficult "
        "to test scoring algorithms in isolation or substitute different grading strategies."
    )
    story.append(Paragraph(before_desc, body_text))

    story.append(PageBreak())

    # =========================================================================
    # PAGE 8: 4. AFTER UML TARGET AND PATTERN SELECTION
    # =========================================================================
    story.append(Paragraph("4. After UML target and pattern selection", section_title))

    uml_after_path = os.path.join(assets_dir, 'uml_after.png')
    if os.path.exists(uml_after_path):
        story.append(RLImage(uml_after_path, width=520, height=265))
    story.append(Paragraph("Figure 2. Target design; pattern classes implemented in the refactor.", caption_style))
    story.append(Spacer(1, 4))

    story.append(Paragraph("Selected patterns", sub_heading))
    patterns_table = [
        [Paragraph("<b>Pattern and role</b>", body_text), Paragraph("<b>Application to this project</b>", body_text), Paragraph("<b>Why it fits</b>", body_text)],
        [
            Paragraph("<b>Creational:</b><br/>Factory", body_text),
            Paragraph("<code>EvaluationCriteriaFactory</code> creates concrete strategy instances (Quiz, CodeLab, Viva, Engagement) based on criterion keys.", body_text),
            Paragraph("Centralizes object creation and prevents viewsets from hardcoding concrete scoring class instantiations.", body_text)
        ],
        [
            Paragraph("<b>Structural:</b><br/>Facade / Adapter", body_text),
            Paragraph("<code>ClassroomFacade</code> unifies lecture lifecycle workflows; <code>StudentActivityAdapter</code> maps legacy scoring payloads to unified dossiers.", body_text),
            Paragraph("Provides a clean, cohesive boundary for controllers while insulating backend domain models from payload shape variations.", body_text)
        ],
        [
            Paragraph("<b>Behavioral:</b><br/>Strategy", body_text),
            Paragraph("<code>IEvaluationStrategy</code> defines the contract for task evaluation; <code>QuizEvaluationStrategy</code> and <code>CodeLabStrategy</code> implement custom rules.", body_text),
            Paragraph("Enables dynamic, runtime algorithm selection and allows instructors to introduce new evaluation criteria seamlessly.", body_text)
        ],
        [
            Paragraph("<b>Behavioral:</b><br/>Observer", body_text),
            Paragraph("<code>LectureEventPublisher</code> notifies subscribed observers (e.g. <code>AttendanceLogger</code>, <code>DossierSyncObserver</code>) on lecture milestones.", body_text),
            Paragraph("Decouples secondary side effects (attendance logging, analytics dispatch) from core lecture lifecycle management.", body_text)
        ]
    ]
    t_patterns = Table(patterns_table, colWidths=[110, 215, 190])
    t_patterns.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(t_patterns)

    story.append(PageBreak())

    # =========================================================================
    # PAGE 9: 5. REFACTORING IMPROVEMENTS AND IMPLEMENTATION
    # =========================================================================
    story.append(Paragraph("5. Refactoring improvement and implementation plan", section_title))

    plan_table_data = [
        [Paragraph("<b>Aspect</b>", body_text), Paragraph("<b>Before</b>", body_text), Paragraph("<b>After target</b>", body_text)],
        [
            Paragraph("<b>Flexibility</b>", body_text),
            Paragraph("Scoring algorithms and evaluation criteria are embedded directly in controller viewsets.", body_text),
            Paragraph("Factory and Strategy patterns isolate criterion creation and scoring algorithms completely.", body_text)
        ],
        [
            Paragraph("<b>Maintainability</b>", body_text),
            Paragraph("Lecture lifecycle, validation, and attendance updates are coordinated across broad procedural modules.", body_text),
            Paragraph("<code>ClassroomFacade</code> coordinates focused domain components through explicit contracts.", body_text)
        ],
        [
            Paragraph("<b>Cohesion</b>", body_text),
            Paragraph("Views manage HTTP serializing, authorization, activity calculation, and persistence concurrently.", body_text),
            Paragraph("Evaluation, adapter normalization, lifecycle coordination, and event logging each have a focused role.", body_text)
        ],
        [
            Paragraph("<b>Coupling</b>", body_text),
            Paragraph("Controllers depend directly on concrete ORM models and procedural side-effect methods.", body_text),
            Paragraph("Controllers depend on abstracted application-facing facades and strategy interfaces.", body_text)
        ],
        [
            Paragraph("<b>Scalability</b>", body_text),
            Paragraph("Synchronous execution of attendance and dossier updates within single request threads.", body_text),
            Paragraph("Decoupled observer event architecture supports asynchronous background workers and queue dispatch.", body_text)
        ]
    ]
    t_plan = Table(plan_table_data, colWidths=[100, 210, 205])
    t_plan.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    story.append(t_plan)
    story.append(Spacer(1, 8))

    story.append(Paragraph("Implementation steps and checks", sub_heading))
    story.append(Paragraph("• <code>backend/classroom/strategies.py</code> defines <code>IEvaluationStrategy</code>, <code>QuizEvaluationStrategy</code>, and <code>CodeLabStrategy</code>. <code>EvaluationCriteriaFactory</code> provides dynamic registration.", bullet_style))
    story.append(Paragraph("• <code>backend/classroom/events.py</code> provides <code>LectureEvent</code>, <code>ILectureObserver</code>, and <code>LectureEventPublisher</code>. <code>AttendanceLogger</code> records verified attendance on lecture milestones.", bullet_style))
    story.append(Paragraph("• <code>backend/classroom/facade.py</code> implements <code>ClassroomFacade</code> and <code>StudentActivityAdapter</code>, centralizing lecture initialization and dossier score normalization.", bullet_style))
    story.append(Paragraph("• <code>backend/classroom/views.py</code> delegates directly to <code>ClassroomFacade</code> while enforcing strict multi-tenant authorization guards for faculty and students.", bullet_style))
    story.append(Paragraph("• The refactoring preserves database schema compatibility and DRF serialization formats, ensuring seamless operation with existing React frontends.", bullet_style))

    story.append(Spacer(1, 4))
    story.append(Paragraph(
        "By modularizing scoring, lifecycle orchestration, and event dispatching, the Student Monitoring System achieves "
        "an enterprise-grade architecture that is resilient to ongoing functional enhancements.", body_text
    ))

    story.append(PageBreak())

    # =========================================================================
    # PAGE 10: 6. REFACTORED SOURCE CODE (PART 1)
    # =========================================================================
    story.append(Paragraph("6. Refactored Source Code", section_title))
    story.append(Paragraph(
        "The following excerpts show the implemented design patterns in the project source. Each figure is taken "
        "from the corresponding Python module; the line numbers match the active codebase.", body_text
    ))
    story.append(Spacer(1, 4))

    code_strat_path = os.path.join(assets_dir, 'code_strategy.png')
    if os.path.exists(code_strat_path):
        story.append(RLImage(code_strat_path, width=520, height=270))
    story.append(Paragraph("Figure 3. Evaluation Criteria Strategy interface and Factory selection in backend/classroom/strategies.py", caption_style))
    story.append(Spacer(1, 6))

    code_obs_path = os.path.join(assets_dir, 'code_observer.png')
    if os.path.exists(code_obs_path):
        story.append(RLImage(code_obs_path, width=520, height=270))
    story.append(Paragraph("Figure 4. Observer event publisher and attendance logger in backend/classroom/events.py", caption_style))

    story.append(PageBreak())

    # =========================================================================
    # PAGE 11: 6. REFACTORED SOURCE CODE (PART 2)
    # =========================================================================
    story.append(Paragraph("Figure 5. Adapter and Facade for a unified classroom interface in backend/classroom/facade.py", caption_style))
    code_fac_path = os.path.join(assets_dir, 'code_facade.png')
    if os.path.exists(code_fac_path):
        story.append(RLImage(code_fac_path, width=520, height=270))
    story.append(Spacer(1, 8))

    story.append(Paragraph("Figure 6. Scoped Controller integration and RBAC security guard in backend/classroom/views.py", caption_style))
    code_ctrl_path = os.path.join(assets_dir, 'code_controller.png')
    if os.path.exists(code_ctrl_path):
        story.append(RLImage(code_ctrl_path, width=520, height=270))

    story.append(PageBreak())

    # =========================================================================
    # PAGE 12: 7. CONCLUSION
    # =========================================================================
    story.append(Spacer(1, 10))
    story.append(Paragraph("7. Conclusion", section_title))
    story.append(Spacer(1, 6))

    conclusion_text = (
        "The <b>Student Monitoring System</b> demonstrates robust separation between the client interface, API routing layer, "
        "business domain logic, and persistence tier. By formalizing architectural boundaries through proven object-oriented design "
        "patterns, the system eliminates legacy procedural coupling.<br/><br/>"
        "• <b>Creational Decoupling (Factory):</b> <code>EvaluationCriteriaFactory</code> centralizes strategy instantiation, eliminating "
        "brittle conditional scoring instantiations across controllers.<br/><br/>"
        "• <b>Algorithm Encapsulation (Strategy):</b> <code>IEvaluationStrategy</code> allows instructors to introduce dynamic quiz, code lab, "
        "viva, and engagement metrics without modifying existing codebase mechanics.<br/><br/>"
        "• <b>Structural Simplification (Facade & Adapter):</b> <code>ClassroomFacade</code> unifies running-lecture closure, cohort enrollment, "
        "and lifecycle state transitions behind a single call, while <code>StudentActivityAdapter</code> normalizes heterogeneous student scoring records.<br/><br/>"
        "• <b>Event-Driven Side Effects (Observer):</b> <code>LectureEventPublisher</code> decouples verified attendance logging and dossier synchronization "
        "from the core lecture lifecycle, ensuring failures in non-critical operations never disrupt primary classroom sessions.<br/><br/>"
        "This refactored architecture establishes a resilient, maintainable, and academically sound foundation for institutional Academic ERP operations."
    )
    story.append(Paragraph(conclusion_text, body_text))
    story.append(Spacer(1, 20))

    # Architectural Impact Table
    impact_data = [
        [Paragraph("<b>Metric</b>", body_text), Paragraph("<b>Pre-Refactoring</b>", body_text), Paragraph("<b>Post-Refactoring (Design Patterns)</b>", body_text)],
        [
            Paragraph("<b>Extensibility</b>", body_text),
            Paragraph("Hardcoded dictionary checks in viewsets.", body_text),
            Paragraph("Plug-and-play Criteria Strategy & Factory registration.", body_text)
        ],
        [
            Paragraph("<b>Coupling Index</b>", body_text),
            Paragraph("High: Controllers directly executed DB updates and scoring.", body_text),
            Paragraph("Low: Controllers delegate to Facade and Observers.", body_text)
        ],
        [
            Paragraph("<b>Testability</b>", body_text),
            Paragraph("Requires full DRF Request factory and database state.", body_text),
            Paragraph("Strategies and Observers can be isolated with mock inputs.", body_text)
        ],
        [
            Paragraph("<b>Security & Isolation</b>", body_text),
            Paragraph("Role filtering scattered across view methods.", body_text),
            Paragraph("Unified Multi-Tenant Scoping at Facade and Router layers.", body_text)
        ]
    ]
    t_impact = Table(impact_data, colWidths=[120, 195, 200])
    t_impact.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f1f5f9')),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(t_impact)

    # Build PDF
    doc.build(story, canvasmaker=AcademicCanvas)
    print("Report generated successfully at:", pdf_dest)

if __name__ == "__main__":
    build_pdf()
