import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

assets_dir = r'c:\Consistency\Django\Student-Monitoring-System\docs\extracted_assets'
os.makedirs(assets_dir, exist_ok=True)

def generate_uml_before():
    fig, ax = plt.subplots(figsize=(10, 4.8), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 50)
    ax.axis('off')

    def draw_box(x, y, w, h, title, subtitle, items, bg_color, border_color):
        rect = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.2,rounding_size=0.8",
                                      facecolor=bg_color, edgecolor=border_color, linewidth=1.2)
        ax.add_patch(rect)
        ax.text(x + w/2, y + h - 2.2, f"<<{title}>>", ha='center', va='center', fontsize=7.5, color='#475569', style='italic')
        ax.text(x + w/2, y + h - 5.0, subtitle, ha='center', va='center', fontsize=9, fontweight='bold', color='#0f172a')
        ax.plot([x + 1, x + w - 1], [y + h - 7.0, y + h - 7.0], color=border_color, linewidth=0.6)
        y_text = y + h - 9.5
        for it in items:
            ax.text(x + 2, y_text, it, ha='left', va='center', fontsize=7.5, color='#334155')
            y_text -= 2.6

    # Boxes
    draw_box(4, 32, 22, 14, "client", "React Client UI", ["Auth: Login / Register", "Faculty: Live & Review", "Student: Dashboard & Diary"], "#e0f2fe", "#38bdf8")
    draw_box(38, 33, 24, 13, "application", "Django REST Framework", ["App Config & SimpleJWT", "CORS & Auth Routing", "Permissions: Role Guards"], "#eff6ff", "#60a5fa")
    draw_box(74, 32, 22, 14, "controller modules", "API ViewSets", ["accounts • classroom", "faculty • students", "subjects • attendance"], "#f1f5f9", "#94a3b8")
    
    draw_box(18, 14, 28, 13, "service module", "classroom_service.py", ["Monolithic start_lecture()", "Hardcoded participation scoring", "Direct querysets in views"], "#f3e8ff", "#c084fc")
    draw_box(54, 14, 28, 13, "integration module", "attendance_sync.py", ["QR Token validation", "Batch attendance updates", "Direct session modifications"], "#fef3c7", "#f59e0b")
    
    draw_box(30, 1, 40, 9, "persistence layer", "Django ORM + SQLite / PostgreSQL", ["User • Student • Faculty • Subject • Lecture • Activity • Attendance"], "#f8fafc", "#64748b")

    # Arrows
    arrowprops = dict(arrowstyle="->", color="#475569", lw=1.2, mutation_scale=10)
    dashedprops = dict(arrowstyle="->", color="#64748b", lw=1.0, linestyle="--", mutation_scale=10)

    # Client -> App -> Controller
    ax.annotate("", xy=(38, 39.5), xytext=(26, 39.5), arrowprops=arrowprops)
    ax.text(32, 40.5, "REST calls", ha='center', fontsize=7, color="#64748b")
    ax.annotate("", xy=(74, 39.5), xytext=(62, 39.5), arrowprops=arrowprops)
    ax.text(68, 40.5, "mounts routes", ha='center', fontsize=7, color="#64748b")

    # Controller -> Services
    ax.annotate("", xy=(32, 27), xytext=(78, 32), arrowprops=arrowprops)
    ax.annotate("", xy=(68, 27), xytext=(85, 32), arrowprops=arrowprops)

    # Services -> DB
    ax.annotate("", xy=(45, 10), xytext=(32, 14), arrowprops=dashedprops)
    ax.annotate("", xy=(55, 10), xytext=(68, 14), arrowprops=dashedprops)

    plt.tight_layout()
    output_file = os.path.join(assets_dir, 'uml_before.png')
    plt.savefig(output_file, bbox_inches='tight', dpi=300)
    plt.close()
    print("Generated", output_file)

def generate_uml_after():
    fig, ax = plt.subplots(figsize=(10, 5.2), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 50)
    ax.axis('off')

    def draw_box(x, y, w, h, title, subtitle, items, bg_color, border_color):
        rect = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.2,rounding_size=0.8",
                                      facecolor=bg_color, edgecolor=border_color, linewidth=1.2)
        ax.add_patch(rect)
        ax.text(x + w/2, y + h - 2.0, f"<<{title}>>", ha='center', va='center', fontsize=7, color='#475569', style='italic')
        ax.text(x + w/2, y + h - 4.5, subtitle, ha='center', va='center', fontsize=8.5, fontweight='bold', color='#0f172a')
        ax.plot([x + 1, x + w - 1], [y + h - 6.2, y + h - 6.2], color=border_color, linewidth=0.5)
        y_text = y + h - 8.2
        for it in items:
            ax.text(x + 1.5, y_text, it, ha='left', va='center', fontsize=7, color='#334155')
            y_text -= 2.2

    # Top Row
    draw_box(2, 36, 19, 12, "boundary", "React Client", ["• Scoped Dashboard UI", "• Real-Time Hand Raise", "• Submit Evaluation Tasks"], "#e0f2fe", "#38bdf8")
    draw_box(26, 36, 20, 12, "controller", "Lecture Controller", ["• validate_request()", "• role_permission_guard()", "• delegate to Facade"], "#f1f5f9", "#94a3b8")
    draw_box(51, 36, 22, 12, "application service", "Classroom Service", ["• coordinate_lecture()", "• verify_class_division()", "• publish_lecture_event()"], "#eff6ff", "#60a5fa")
    draw_box(78, 36, 20, 12, "facade / adapter", "Classroom Facade", ["• start_live_session()", "• record_evaluation()", "• sync_attendance()"], "#ecfdf5", "#34d399")

    # Middle Row (Patterns)
    draw_box(2, 18, 22, 12, "factory", "EvaluationCriteriaFactory", ["+ create_strategy(type):", "    IEvaluationStrategy", "+ register_criteria()"], "#fef3c7", "#f59e0b")
    draw_box(34, 18, 28, 12, "interface", "IEvaluationStrategy", ["+ evaluate_task(activity, data): int", "+ calculate_aggregate_score(): float", "+ get_rubric_weights(): dict"], "#f3e8ff", "#c084fc")
    draw_box(72, 18, 26, 12, "subject / publisher", "LectureEventPublisher", ["+ subscribe(observer: ILectureObserver)", "+ unsubscribe(observer)", "+ notify_lecture_state(event)"], "#fee2e2", "#f87171")

    # Bottom Row (Concrete Strategies & Observers)
    draw_box(20, 2, 26, 11, "concrete strategy", "QuizEvaluationStrategy", ["+ evaluate_task(submission)", "+ auto_grade_mcq(): int"], "#faf5ff", "#d8b4fe")
    draw_box(50, 2, 26, 11, "concrete strategy", "CodeLabStrategy", ["+ evaluate_task(code_snippet)", "+ run_unit_tests(): int"], "#faf5ff", "#d8b4fe")
    draw_box(80, 2, 18, 11, "observer", "AttendanceLogger", ["+ on_lecture_event()", "+ mark_present_safe()"], "#fef2f2", "#fca5a5")

    # Connectors
    arrowprops = dict(arrowstyle="->", color="#334155", lw=1.2, mutation_scale=9)
    dashedprops = dict(arrowstyle="->", color="#64748b", lw=1.0, linestyle="--", mutation_scale=9)

    # Top Flow
    ax.annotate("", xy=(26, 42), xytext=(21, 42), arrowprops=arrowprops)
    ax.annotate("", xy=(51, 42), xytext=(46, 42), arrowprops=arrowprops)
    ax.annotate("", xy=(78, 42), xytext=(73, 42), arrowprops=arrowprops)

    # Facade / Service connects to Factory & Publisher
    ax.annotate("", xy=(13, 30), xytext=(36, 36), arrowprops=dashedprops)
    ax.text(22, 33, "selects criteria", fontsize=6.5, color="#64748b")
    
    ax.annotate("", xy=(85, 30), xytext=(62, 36), arrowprops=dashedprops)
    ax.text(76, 33, "publishes events", fontsize=6.5, color="#64748b")

    # Factory -> Interface
    ax.annotate("", xy=(34, 24), xytext=(24, 24), arrowprops=dashedprops)
    ax.text(28, 25.5, "creates", fontsize=6.5, color="#64748b")

    # Interface -> Concrete Strategies (Inheritance/Implementation)
    ax.annotate("", xy=(33, 13), xytext=(42, 18), arrowprops=dashedprops)
    ax.annotate("", xy=(63, 13), xytext=(54, 18), arrowprops=dashedprops)

    # Publisher -> Observer
    ax.annotate("", xy=(89, 13), xytext=(85, 18), arrowprops=dashedprops)
    ax.text(88, 15.5, "notifies", fontsize=6.5, color="#64748b")

    plt.tight_layout()
    output_file = os.path.join(assets_dir, 'uml_after.png')
    plt.savefig(output_file, bbox_inches='tight', dpi=300)
    plt.close()
    print("Generated", output_file)

if __name__ == "__main__":
    generate_uml_before()
    generate_uml_after()
