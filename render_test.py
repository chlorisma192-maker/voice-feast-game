from PIL import Image, ImageDraw

img = Image.open('map.png').convert('RGBA')
draw = ImageDraw.Draw(img)
w, h = img.size

# Computed targets
targets = {
    'usa': (0.19 * w, 0.27 * h),
    'italy': (0.50 * w, 0.32 * h),
    'china': (0.71 * w, 0.27 * h),
    'japan': (0.85 * w, 0.33 * h)
}

for name, (px, py) in targets.items():
    r = 10
    draw.ellipse((px-r, py-r, px+r, py+r), fill='red')

img.save('test_map.png')
import base64
with open("test_map.png", "rb") as image_file:
    print(base64.b64encode(image_file.read()).decode('utf-8')[:100] + "...")
