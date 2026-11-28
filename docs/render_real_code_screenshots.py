import os
from PIL import Image, ImageDraw, ImageFont

assets_dir = r'c:\Consistency\Django\Student-Monitoring-System\docs\extracted_assets'
os.makedirs(assets_dir, exist_ok=True)

def render_real_file_snippet(file_path, start_line, end_line, output_name, badge_text, display_title=None):
    with open(file_path, 'r', encoding='utf-8') as f:
        all_lines = f.readlines()

    selected_lines = all_lines[start_line - 1 : end_line]
    clean_lines = [l.rstrip('\r\n') for l in selected_lines]

    width = 1200
    line_h = 24
    header_h = 48
    padding_top = 18
    padding_bottom = 20
    height = header_h + padding_top + len(clean_lines) * line_h + padding_bottom

    img = Image.new('RGB', (width, height), color='#1e1e2e')
    draw = ImageDraw.Draw(img)

    # Mac window top bar
    draw.rectangle([0, 0, width, header_h], fill='#181825')
    draw.ellipse([20, 18, 32, 30], fill='#f38ba8')
    draw.ellipse([40, 18, 52, 30], fill='#f9e2af')
    draw.ellipse([60, 18, 72, 30], fill='#a6e3a1')

    try:
        font_title = ImageFont.truetype("arialbd.ttf", 13)
        font_code = ImageFont.truetype("consola.ttf", 14)
        font_badge = ImageFont.truetype("arialbd.ttf", 11)
    except:
        font_title = font_code = font_badge = ImageFont.load_default()

    # Display Title
    rel_path = display_title or os.path.relpath(file_path, r'c:\Consistency\Django\Student-Monitoring-System')
    draw.text((95, 16), rel_path.replace('\\', '/'), font=font_title, fill='#cdd6f4')

    # Badge on right
    bbox = font_badge.getbbox(badge_text)
    bw = bbox[2] - bbox[0] + 16
    draw.rounded_rectangle([width - bw - 20, 12, width - 20, 36], radius=5, fill='#313244')
    draw.text((width - bw - 12, 16), badge_text, font=font_badge, fill='#89b4fa')

    # Draw line numbers and syntax highlighted text
    y = header_h + padding_top
    for idx, line in enumerate(clean_lines):
        line_num = str(start_line + idx).rjust(3)
        draw.text((25, y), line_num, font=font_code, fill='#585b70')

        # Simple tokenizer
        x = 75
        words = line.split(' ')
        for w in words:
            color = '#cdd6f4' # Default
            if w in ['class', 'def', 'return', 'import', 'from', 'if', 'else', 'for', 'in', 'try', 'except', 'pass', 'while']:
                color = '#cba6f7' # Keyword (purple)
            elif w.startswith('@') or w in ['abstractmethod', 'classmethod', 'staticmethod', 'dataclass', 'transaction.atomic']:
                color = '#fab387' # Decorator (peach)
            elif w.startswith('"') or w.startswith("'") or w.endswith('"') or w.endswith("'"):
                color = '#a6e3a1' # String (green)
            elif w in ['self', 'None', 'True', 'False', 'int', 'str', 'Dict', 'Any', 'List', 'Type', 'ABC']:
                color = '#f38ba8' # Types/Builtins (red)
            elif w.startswith('#'):
                color = '#6c7086' # Comment (gray)
            
            draw.text((x, y), w + ' ', font=font_code, fill=color)
            x += font_code.getlength(w + ' ')

        y += line_h

    out_path = os.path.join(assets_dir, output_name)
    img.save(out_path, dpi=(300, 300))
    print(f"Rendered {output_name} ({start_line}-{end_line}) from {file_path}")

# Figure 3: strategies.py (Strategy Interface & Factory)
render_real_file_snippet(
    r'c:\Consistency\Django\Student-Monitoring-System\backend\classroom\strategies.py',
    10, 35, 'code_strategy.png', 'STRATEGY + FACTORY',
    'backend/classroom/strategies.py • IEvaluationStrategy & Factory'
)

# Figure 4: events.py (Observer Pattern & Attendance Logger)
render_real_file_snippet(
    r'c:\Consistency\Django\Student-Monitoring-System\backend\classroom\events.py',
    12, 37, 'code_observer.png', 'OBSERVER PATTERN',
    'backend/classroom/events.py • LectureEventPublisher & Observers'
)

# Figure 5: facade.py (Facade & Adapter)
render_real_file_snippet(
    r'c:\Consistency\Django\Student-Monitoring-System\backend\classroom\facade.py',
    12, 38, 'code_facade.png', 'FACADE + ADAPTER',
    'backend/classroom/facade.py • ClassroomFacade & ActivityAdapter'
)

# Figure 6: views.py (Scoped Controller & Role Guard)
render_real_file_snippet(
    r'c:\Consistency\Django\Student-Monitoring-System\backend\classroom\views.py',
    38, 62, 'code_controller.png', 'SCOPED RBAC CONTROLLER',
    'backend/classroom/views.py • Scoped Role Guard & Facade Integration'
)
