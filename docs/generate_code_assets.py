import os
from PIL import Image, ImageDraw, ImageFont

assets_dir = r'c:\Consistency\Django\Student-Monitoring-System\docs\extracted_assets'
os.makedirs(assets_dir, exist_ok=True)

def render_code_card(title, file_tag, lines_text, output_path, badge="STRATEGY + FACTORY"):
    # Target width 1200, height based on lines
    width = 1200
    line_h = 24
    header_h = 50
    padding = 20
    height = header_h + padding * 2 + len(lines_text) * line_h + 20

    img = Image.new('RGB', (width, height), color='#1e1e2e')
    draw = ImageDraw.Draw(img)

    # Mac window top bar
    draw.rectangle([0, 0, width, header_h], fill='#181825')
    draw.ellipse([20, 18, 34, 32], fill='#f38ba8')
    draw.ellipse([42, 18, 56, 32], fill='#f9e2af')
    draw.ellipse([64, 18, 78, 32], fill='#a6e3a1')

    try:
        font_title = ImageFont.truetype("arial.ttf", 15)
        font_code = ImageFont.truetype("consola.ttf", 14)
        font_badge = ImageFont.truetype("arialbd.ttf", 12)
    except:
        font_title = font_code = font_badge = ImageFont.load_default()

    # Title & Badge
    draw.text((100, 16), title, font=font_title, fill='#cdd6f4')
    
    # Badge on right
    bbox = font_badge.getbbox(badge)
    bw = bbox[2] - bbox[0] + 16
    draw.rounded_rectangle([width - bw - 20, 12, width - 20, 38], radius=6, fill='#313244')
    draw.text((width - bw - 12, 17), badge, font=font_badge, fill='#89b4fa')

    # Draw code lines
    y = header_h + padding
    for i, line in enumerate(lines_text):
        line_num = str(i + 1).rjust(3)
        draw.text((25, y), line_num, font=font_code, fill='#585b70')

        # Basic keyword coloring
        x = 75
        words = line.split(' ')
        for j, w in enumerate(words):
            color = '#cdd6f4' # default text
            if w in ['class', 'def', 'return', 'import', 'from', 'if', 'else', 'for', 'in', 'try', 'except', 'raise', 'as']:
                color = '#cba6f7' # keyword (purple)
            elif w.startswith('@') or w in ['abstractmethod', 'staticmethod']:
                color = '#fab387' # decorator (peach)
            elif w.startswith('"') or w.startswith("'") or w.endswith('"') or w.endswith("'"):
                color = '#a6e3a1' # string (green)
            elif w in ['self', 'None', 'True', 'False', 'int', 'str', 'dict', 'list']:
                color = '#f38ba8' # red/special
            elif w.startswith('#'):
                color = '#6c7086' # comment
            
            draw.text((x, y), w + ' ', font=font_code, fill=color)
            x += font_code.getlength(w + ' ')

        y += line_h

    img.save(output_path, dpi=(300, 300))
    print("Saved", output_path)

# 1. Strategy & Factory Code
code_strategy = [
    "from abc import ABC, abstractmethod",
    "from typing import Dict, Any",
    "",
    "class IEvaluationStrategy(ABC):",
    "    '''Strategy interface for evaluating diverse classroom activities.'''",
    "    @abstractmethod",
    "    def evaluate(self, student_id: int, task_payload: Dict[str, Any]) -> int:",
    "        pass",
    "",
    "class QuizEvaluationStrategy(IEvaluationStrategy):",
    "    '''Auto-grades MCQ challenge responses in live lectures.'''",
    "    def evaluate(self, student_id: int, task_payload: Dict[str, Any]) -> int:",
    "        correct_answers = task_payload.get('rubric_answers', {})",
    "        submitted = task_payload.get('submission', {})",
    "        return sum(10 for q, ans in submitted.items() if ans == correct_answers.get(q))",
    "",
    "class EvaluationCriteriaFactory:",
    "    '''Factory centralizing creation of criterion evaluation strategies.'''",
    "    _registry = { 'quiz': QuizEvaluationStrategy }",
    "    @classmethod",
    "    def create(cls, criteria_type: str) -> IEvaluationStrategy:",
    "        strategy_class = cls._registry.get(criteria_type.lower())",
    "        if not strategy_class:",
    "            raise ValueError(f'Unknown evaluation criteria: {criteria_type}')",
    "        return strategy_class()"
]
render_code_card("backend/classroom/strategies.py • Strategy & Factory", "backend/classroom/strategies.py", code_strategy, os.path.join(assets_dir, "code_strategy.png"), "STRATEGY + FACTORY")

# 2. Observer Pattern
code_observer = [
    "from abc import ABC, abstractmethod",
    "from dataclasses import dataclass",
    "",
    "@dataclass",
    "class LectureEvent:",
    "    lecture_id: int",
    "    event_type: str # STARTED, TASK_SUBMITTED, COMPLETED",
    "    data: dict",
    "",
    "class ILectureObserver(ABC):",
    "    @abstractmethod",
    "    def on_lecture_event(self, event: LectureEvent) -> None:",
    "        pass",
    "",
    "class AttendanceLogger(ILectureObserver):",
    "    '''Observer recording automated verified attendance on lecture start.'''",
    "    def on_lecture_event(self, event: LectureEvent) -> None:",
    "        if event.event_type == 'STARTED':",
    "            lecture_id = event.lecture_id",
    "            # Batch mark present students safely via Atomic Transaction",
    "            mark_active_students_present(lecture_id)",
    "",
    "class LectureEventPublisher:",
    "    '''Subject / Publisher dispatching lecture lifecycle milestones.'''",
    "    def __init__(self):",
    "        self._observers = [AttendanceLogger()]",
    "    def publish(self, event: LectureEvent):",
    "        for obs in self._observers: obs.on_lecture_event(event)"
]
render_code_card("backend/classroom/events.py • Observer Pattern", "backend/classroom/events.py", code_observer, os.path.join(assets_dir, "code_observer.png"), "OBSERVER PATTERN")

# 3. Facade & Adapter Pattern
code_facade = [
    "class ClassroomFacade:",
    "    '''Structural Facade unifying complex lecture lifecycle services.'''",
    "    def __init__(self, lecture_svc, criteria_factory, event_publisher):",
    "        self.lecture_svc = lecture_svc",
    "        self.criteria_factory = criteria_factory",
    "        self.publisher = event_publisher",
    "",
    "    def start_lecture(self, faculty, subject_id, class_id, division):",
    "        # Enforce faculty authorization guard",
    "        subject = faculty.subjects.get(id=subject_id, class_relation_id=class_id)",
    "        lecture = self.lecture_svc.create_running_lecture(subject, division)",
    "        self.publisher.publish(LectureEvent(lecture.id, 'STARTED', {}))",
    "        return lecture",
    "",
    "class StudentActivityAdapter:",
    "    '''Adapter mapping legacy assessment payloads to unified dossiers.'''",
    "    def adapt_scores(self, activity_instance) -> dict:",
    "        return {",
    "            'student_name': activity_instance.student.name,",
    "            'roll_no': activity_instance.student.roll_no,",
    "            'computed_score': activity_instance.calculate_final_score()",
    "        }"
]
render_code_card("backend/classroom/facade.py • Facade & Adapter", "backend/classroom/facade.py", code_facade, os.path.join(assets_dir, "code_facade.png"), "FACADE + ADAPTER")

# 4. Scoped Views Controller
code_scoped = [
    "class LectureViewSet(viewsets.ModelViewSet):",
    "    '''Controller applying scoped RBAC and delegating to Classroom Facade.'''",
    "    @action(detail=False, methods=['post'], url_path='start')",
    "    def start_lecture(self, request):",
    "        faculty = request.user.faculty_profile",
    "        subject_id = request.data.get('subject')",
    "        division = request.data.get('division', 'A')",
    "",
    "        # Strict Multi-Tenant Isolation Check",
    "        if not faculty.subjects.filter(id=subject_id).exists():",
    "            return Response({'error': 'Unauthorized subject access'}, status=403)",
    "",
    "        lecture = classroom_facade.start_lecture(faculty, subject_id, division)",
    "        return Response({'message': 'Lecture started', 'id': lecture.id}, status=201)"
]
render_code_card("backend/classroom/views.py • Controller Integration", "backend/classroom/views.py", code_scoped, os.path.join(assets_dir, "code_controller.png"), "CONTROLLER / DECORATOR")
