import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import assemble, preview, bpy
rig, body, face, dumb = assemble.build()
out = sys.argv[sys.argv.index('--') + 1]
print('verts', len(body.data.vertices), len(face.data.vertices))
preview.setup_render(out + '_front.png', (500, 900), (0, -6.5, 0.95), (0, 0, 0.95), 70)
preview.setup_render(out + '_side.png', (500, 900), (6.5, 0, 0.95), (0, 0, 0.95), 70)
preview.setup_render(out + '_head.png', (700, 700), (0, -1.6, 1.74), (0, 0, 1.73), 70)
