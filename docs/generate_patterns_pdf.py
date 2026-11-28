import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont('Helvetica', 8)
        self.setFillColor(colors.HexColor('#64748b'))
        
        # Running header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(40, 755, 'Student Monitoring System — OO Design Patterns Technical Report')
            self.setStrokeColor(colors.HexColor('#e2e8f0'))
            self.setLineWidth(0.5)
            self.line(40, 748, 572, 748)
            
        # Running footer
        page_str = f'Page {self._pageNumber} of {page_count}'
        self.drawRightString(572, 25, page_str)
        self.drawString(40, 25, 'Apex Institute • Academic ERP Architecture Specification')
        self.setStrokeColor(colors.HexColor('#e2e8f0'))
        self.setLineWidth(0.5)
        self.line(40, 35, 572, 35)
        self.restoreState()

def build_pdf():
    output_path = r'c:\Consistency\Django\Student-Monitoring-System\docs\Design_Patterns_Implementation_Report.pdf'
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=40,
        rightMargin=40,
        topMargin=45,
        bottomMargin=45
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#0f172a'),
        spaceAfter=4
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor('#475569'),
        spaceAfter=10
    )

    h1_style = ParagraphStyle(
        'SectionH1',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'PatternH2',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor('#1e1b4b'),
        spaceBefore=4,
        spaceAfter=2,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor('#334155'),
        spaceAfter=5
    )

    intent_box = ParagraphStyle(
        'IntentBox',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#1e293b')
    )

    impl_box = ParagraphStyle(
        'ImplBox',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor('#0f172a')
    )

    table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.white
    )

    table_body = ParagraphStyle(
        'TableBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor('#1e293b')
    )

    table_body_bold = ParagraphStyle(
        'TableBodyBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=9.5,
        textColor=colors.HexColor('#1e293b')
    )

    story = []

    # Title & Metadata
    story.append(Paragraph('Object-Oriented Design Patterns Technical Report', title_style))
    story.append(Paragraph('<b>System:</b> Student Monitoring System (SMS) | <b>Curriculum Ref:</b> CS211 ooDesignPatterns (Gamma, Helm, Johnson, Vlissides - GoF)', subtitle_style))
    story.append(HRFlowable(width='100%', thickness=1.5, color=colors.HexColor('#4f46e5'), spaceBefore=0, spaceAfter=8))

    # Executive Overview
    exec_summary_text = (
        'This document provides a comprehensive technical mapping of the 10 Gang of Four (GoF) object-oriented design patterns '
        'presented in the CS211 curriculum directly to their implementation in the <b>Student Monitoring System</b> '
        '(Django REST Framework backend + React 18 frontend). Each pattern includes its formal intent, source file locations, '
        'and concrete architectural role.'
    )
    story.append(Paragraph(exec_summary_text, body_style))
    story.append(Spacer(1, 4))

    patterns = [
        {
            'num': 1,
            'name': 'The Facade Pattern',
            'type': 'Structural Pattern',
            'slides': 'Slides 24–28',
            'intent': 'Provide a single, unified interface to a set of interfaces/modules in a subsystem. Abstracts an entire subsystem into one high-level interface to reduce coupling and simplify client interactions.',
            'where': 'frontend/src/services/api.js, services/classroomService.js, services/authService.js, services/attendanceService.js',
            'how': (
                '• React components never make direct Axios calls or format raw HTTP headers manually.<br/>'
                '• <b>api.js</b> serves as a client facade encapsulating Axios interceptors, baseURL, and automatic Bearer JWT injection.<br/>'
                '• Dedicated service facades (e.g. <b>classroomService.js</b>) expose clean domain operations like <code>startLecture()</code>, '
                '<code>getActiveLecture()</code>, and <code>saveSubjectRubric()</code>, isolating UI code from API endpoint details.'
            )
        },
        {
            'num': 2,
            'name': 'The Observer Pattern',
            'type': 'Behavioral Pattern',
            'slides': 'Slides 36–41',
            'intent': 'Define a one-to-many dependency between objects so that when one object changes state, all its dependents are notified and updated automatically without tight coupling.',
            'where': 'frontend/src/pages/admin/LiveClassroom.jsx, pages/student/Classroom.jsx, contexts/AuthContext.jsx',
            'how': (
                '• In the Live Classroom, when faculty broadcasts coding challenges or quizzes, the publisher emits state changes via '
                '<code>window.dispatchEvent(new Event("storage"))</code>.<br/>'
                '• Student browser tabs act as <b>Observers</b>: <code>window.addEventListener("storage", handleEvent)</code>, '
                'reactively receiving and rendering updates without polling.<br/>'
                '• <b>AuthContext.jsx</b> provides an observable authentication state, notifying all protected routes upon login/logout.'
            )
        },
        {
            'num': 3,
            'name': 'The Adapter Pattern',
            'type': 'Structural Pattern',
            'slides': 'Slides 8–12',
            'intent': 'Convert the interface of a class into another interface that clients expect. Adapter lets classes work together that couldn’t otherwise because of incompatible interfaces.',
            'where': 'frontend/src/utils/rubricUtils.js, backend/classroom/serializers.py',
            'how': (
                '• <b>rubricUtils.js</b> (<code>getCriterionScore</code>) acts as an object adapter: it reconciles legacy boolean columns '
                '(<code>oral_answer</code>, <code>written_answer</code>, <code>coding_answer</code>, <code>homework_completed</code>) and dynamic JSON '
                'dictionaries (<code>custom_scores</code>) into a uniform numerical score consumed cleanly by UI cards and tables.<br/>'
                '• Django REST Framework <b>ModelSerializers</b> adapt relational database models into JSON schemas consumed by React.'
            )
        },
        {
            'num': 4,
            'name': 'The Mediator Pattern',
            'type': 'Behavioral Pattern',
            'slides': 'Slides 29–35',
            'intent': 'Define an object that encapsulates how a set of objects interact, rather than having the objects refer to each other explicitly. Replaces many-to-many interactions with centralized communication.',
            'where': 'frontend/src/pages/admin/LiveClassroom.jsx, components/classroom/ReviewSubmissionModal.jsx',
            'how': (
                '• In <b>LiveClassroom.jsx</b>, child components (LectureHeader, LiveStats, LiveStudentTable, RubricSettingsModal, '
                'ReviewSubmissionModal) never invoke or reference each other directly.<br/>'
                '• The parent container acts as the <b>ConcreteMediator</b>: it manages shared state, coordinates grading updates, '
                'and synchronizes student marks across modal dialogs and live tables.'
            )
        },
        {
            'num': 5,
            'name': 'The Template Method Pattern',
            'type': 'Behavioral Pattern',
            'slides': 'Slides 61–65',
            'intent': 'Define the skeleton of an algorithm in an operation, deferring some steps to subclasses. Subclasses redefine certain steps without altering the algorithm’s structure.',
            'where': 'backend/classroom/views.py (Django ModelViewSet), frontend/src/layouts/AdminLayout.jsx',
            'how': (
                '• Django DRF <b>ModelViewSet</b> and <b>GenericAPIView</b> establish an invariable request processing skeleton: '
                '<code>dispatch() → initial() → get_queryset() → filter_backends() → perform_create()</code>.<br/>'
                '• Views like <code>SubjectRubricViewSet</code> override specific steps (e.g. <code>get_queryset()</code>) while inheriting validation and transactions.<br/>'
                '• React Layout components (<b>AdminLayout</b>, <b>FacultyLayout</b>) define the structural template (Sidebar + Navbar + <code>&lt;Outlet /&gt;</code>).'
            )
        },
        {
            'num': 6,
            'name': 'The Composite Pattern',
            'type': 'Structural Pattern',
            'slides': 'Slides 18–23',
            'intent': 'Compose objects into tree structures to represent part-whole hierarchies. Composite lets clients treat individual objects and compositions of objects uniformly.',
            'where': 'frontend/src/components/ui/Card.jsx, backend/classroom/models.py (SubjectRubric)',
            'how': (
                '• In React, atomic leaf elements (Button, Input, RatingStars, Icon) and composite containers (Card, Modal, Section) are composed recursively '
                'and treated uniformly through the standard <code>children</code> prop.<br/>'
                '• An assessment rubric is composed of multiple individual criteria (Attendance, Coding, Quizzes, Custom components), which are uniformly aggregated '
                'and calculated into a composite score.'
            )
        },
        {
            'num': 7,
            'name': 'The Memento Pattern',
            'type': 'Behavioral Pattern',
            'slides': 'Slides 66–70',
            'intent': 'Without violating encapsulation, capture and externalize an object’s internal state so that the object can be restored to this state later (state snapshots / undo functionality).',
            'where': 'backend/classroom/models.py (Lecture archive), frontend/src/pages/admin/LectureHistory.jsx',
            'how': (
                '• When a live lecture concludes, the system creates an immutable state snapshot: student attendance, individual criteria scores, '
                'submitted solution code, and files are stored in the historical archive.<br/>'
                '• <b>LectureHistory.jsx</b> acts as the Caretaker: it loads and inspects past session states, allowing faculty to review or adjust grades '
                'without altering or corrupting active lecture states.'
            )
        },
        {
            'num': 8,
            'name': 'The Flyweight Pattern',
            'type': 'Structural Pattern',
            'slides': 'Slides 42–52',
            'intent': 'Use sharing to support large numbers of finely-grained objects efficiently by separating intrinsic (sharable) state from extrinsic (context-dependent) state.',
            'where': 'frontend/src/components/classroom/LiveStats.jsx & components/dashboard/StatsCard.jsx',
            'how': (
                '• Rather than creating dedicated style configurations for every individual student card or metric card, '
                '<b>LiveStats.jsx</b> (<code>getCriterionTheme</code>) and <b>StatsCard.jsx</b> (<code>colorThemes</code>) pull from a single shared pool of style objects.<br/>'
                '• Intrinsic state (colors, background badges, icons) is shared; extrinsic state (scores, attendance counts, values) is passed dynamically at render.'
            )
        },
        {
            'num': 9,
            'name': 'The Iterator Pattern',
            'type': 'Behavioral Pattern',
            'slides': 'Slides 53–60',
            'intent': 'Provide a clean, abstract way to access all elements of an aggregate (container) without exposing its underlying internal representation.',
            'where': 'React .map() in all Dashboard views, backend/attendance/views.py (Django QuerySet iterators)',
            'how': (
                '• Across React dashboards, aggregates of criteria (<code>activeCriteria.map()</code>), student activities (<code>activities.map()</code>), '
                'and quick actions are traversed sequentially via standard iterator semantics.<br/>'
                '• Django ORM querysets implement Python’s iterator protocol, streaming records sequentially without buffering entire database tables into memory.'
            )
        },
        {
            'num': 10,
            'name': 'The Bridge Pattern',
            'type': 'Structural Pattern',
            'slides': 'Slides 13–17',
            'intent': 'Decouple an abstraction from its implementation so that the two can vary independently across multiple orthogonal dimensions.',
            'where': 'Role-Based Access Control (RBAC) & Navigation Layouts: frontend/src/layouts/*, services/authService.js',
            'how': (
                '• Decouples the <b>Role Abstraction Dimension</b> (Admin, Faculty, Student) from the <b>Functional Capability Dimension</b> '
                '(Live Classroom, Attendance Verification, Study Diary, Dossier Reports).<br/>'
                '• New user roles or new assessment modules can be added independently without requiring a combinatorial explosion of role-specific subclasses.'
            )
        }
    ]

    for p in patterns:
        pattern_flow = []
        
        # Header block
        header_table = Table(
            [[
                Paragraph(f'<b>{p["num"]}. {p["name"]}</b> ({p["type"]})', h2_style),
                Paragraph(f'<font color="#4f46e5"><b>{p["slides"]}</b></font>', ParagraphStyle('Ref', parent=styles['Normal'], alignment=2, fontName='Helvetica-Bold', fontSize=8))
            ]],
            colWidths=[420, 112]
        )
        header_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 1),
            ('TOPPADDING', (0,0), (-1,-1), 1),
        ]))
        pattern_flow.append(header_table)
        
        # Intent Box
        intent_content = [[
            Paragraph('<b>Formal Intent (GoF):</b> ' + p['intent'], intent_box)
        ]]
        intent_t = Table(intent_content, colWidths=[532])
        intent_t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('LEFTPADDING', (0,0), (-1,-1), 6),
            ('RIGHTPADDING', (0,0), (-1,-1), 6),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ]))
        pattern_flow.append(intent_t)
        pattern_flow.append(Spacer(1, 2))
        
        # Implementation Box
        impl_content = [
            [Paragraph('<b>Where in Project:</b> <code>' + p['where'] + '</code>', impl_box)],
            [Paragraph('<b>Implementation in Codebase:</b><br/>' + p['how'], impl_box)]
        ]
        impl_t = Table(impl_content, colWidths=[532])
        impl_t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f1f5f9')),
            ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#94a3b8')),
            ('LEFTPADDING', (0,0), (-1,-1), 6),
            ('RIGHTPADDING', (0,0), (-1,-1), 6),
            ('TOPPADDING', (0,0), (-1,-1), 4),
            ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ]))
        pattern_flow.append(impl_t)
        pattern_flow.append(Spacer(1, 6))
        
        story.append(KeepTogether(pattern_flow))

    story.append(PageBreak())

    # Summary Matrix Table
    story.append(Paragraph('Architectural Pattern Summary Matrix', h1_style))
    story.append(Paragraph('Quick-reference matrix mapping the 10 GoF patterns to project layers:', body_style))
    story.append(Spacer(1, 4))

    matrix_rows = [
        [
            Paragraph('Pattern Name', table_header),
            Paragraph('GoF Type', table_header),
            Paragraph('CS211 Slides', table_header),
            Paragraph('Project Location', table_header),
            Paragraph('Architectural Function', table_header)
        ]
    ]

    summary_records = [
        ('Facade', 'Structural', 'Slides 24–28', 'services/*.js, api.js', 'Abstracts Axios HTTP transport & token auth'),
        ('Observer', 'Behavioral', 'Slides 36–41', 'LiveClassroom.jsx, Classroom.jsx', 'Real-time broadcast sync across tabs via storage events'),
        ('Adapter', 'Structural', 'Slides 8–12', 'rubricUtils.js, DRF Serializers', 'Normalizes legacy boolean & custom JSON scoring schema'),
        ('Mediator', 'Behavioral', 'Slides 29–35', 'LiveClassroom.jsx, ReviewModal', 'Coordinates header, stats, table, and modal interactions'),
        ('Template Method', 'Behavioral', 'Slides 61–65', 'ModelViewSet, Layout components', 'Defines invariant request & layout rendering skeletons'),
        ('Composite', 'Structural', 'Slides 18–23', 'React UI Tree, SubjectRubric', 'Uniform recursive composition of UI and grading rubrics'),
        ('Memento', 'Behavioral', 'Slides 66–70', 'LectureHistory.jsx, Lecture archive', 'Captures immutable lecture session state snapshots'),
        ('Flyweight', 'Structural', 'Slides 42–52', 'LiveStats.jsx (theme pools)', 'Shares immutable visual styles across fine-grained cards'),
        ('Iterator', 'Behavioral', 'Slides 53–60', 'React .map(), Django QuerySets', 'Abstract sequential traversal of collections & records'),
        ('Bridge', 'Structural', 'Slides 13–17', 'Role RBAC & Capability Layouts', 'Decouples role dimensions from functional modules')
    ]

    for rec in summary_records:
        matrix_rows.append([
            Paragraph(rec[0], table_body_bold),
            Paragraph(rec[1], table_body),
            Paragraph(rec[2], table_body),
            Paragraph(f'<code>{rec[3]}</code>', table_body),
            Paragraph(rec[4], table_body)
        ])

    matrix_table = Table(matrix_rows, colWidths=[68, 62, 60, 150, 192])
    matrix_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0f172a')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 4),
        ('RIGHTPADDING', (0,0), (-1,-1), 4),
    ]))

    story.append(matrix_table)
    story.append(Spacer(1, 10))

    conclusion_text = (
        '<b>Architectural Conclusion:</b> Implementing these 10 Gang of Four patterns provides high cohesion, '
        'low coupling, robust error isolation, and scalability. Faculty and administrators can customize assessment rubrics, '
        'broadcast real-time challenges, and inspect academic dossiers without breaking core system infrastructure.'
    )
    story.append(Paragraph(conclusion_text, body_style))

    doc.build(story, canvasmaker=NumberedCanvas)
    print('PDF successfully generated at:', output_path)

if __name__ == '__main__':
    build_pdf()
