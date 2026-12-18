"""Stage 2 – body anatomy: torso+legs (one mesh), left arm+hand (mirrored for the right)."""
import numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sdf import *

# joint landmarks (left side, +x). Character faces -Y.
SHOULDER = np.array([0.200, 0.0, 1.490]); ELBOW = np.array([0.262, 0.004, 1.190]); WRIST = np.array([0.292, -0.030, 0.940])
HIP = np.array([0.095, 0.0, 0.925]); KNEE = np.array([0.100, -0.012, 0.505]); ANKLE = np.array([0.100, 0.0, 0.090])

def torso_legs():
    g = Grid((-0.33, -0.23, -0.005), (0.33, 0.19, 1.60), 0.0025); A = g.add
    # core
    A(ellipsoid((0, 0.008, 0.955), (0.155, 0.105, 0.100)), (0, 0, 0.955), 0.2, 0.03)                          # pelvis
    A(ellipsoid((0, 0.0, 1.11), (0.140, 0.096, 0.130)), (0, 0, 1.11), 0.2, 0.05)                            # waist
    A(ellipsoid((0, 0.004, 1.34), (0.176, 0.112, 0.16)), (0, 0, 1.34), 0.3, 0.04)                         # rib cage
    A(ellipsoid((0, 0.0, 1.470), (0.214, 0.108, 0.080)), (0, 0, 1.47), 0.25, 0.03)                           # shoulder girdle
    A(ellipsoid((0.098, -0.074, 1.410), (0.100, 0.046, 0.066), sym=True, rot=(8, 0, 0)), (0, -0.07, 1.41), (0.2, 0.1, 0.1), 0.02)    # pecs
    A(ellipsoid((0.150, 0.050, 1.390), (0.034, 0.058, 0.105), sym=True), (0, 0.05, 1.39), (0.2, 0.1, 0.16), 0.035)                  # lats
    A(ellipsoid((0.090, 0.030, 1.540), (0.105, 0.062, 0.042), sym=True, rot=(0, 0, 16)), (0, 0.03, 1.54), (0.2, 0.1, 0.1), 0.03)    # trapezius
    for i, z in enumerate((1.285, 1.215, 1.145, 1.075)):                                                                                   # abdominals
        A(ellipsoid((0.034, -0.098, z), (0.036, 0.008, 0.029), sym=True), (0, -0.101, z), (0.1, 0.05, 0.05), 0.03)
    A(ellipsoid((0.105, -0.045, 1.045), (0.03, 0.06, 0.06), sym=True, rot=(0, 0, -20)), (0, -0.05, 1.045), (0.15, 0.1, 0.1), 0.02)  # obliques
    A(ellipsoid((0.090, 0.066, 0.935), (0.080, 0.070, 0.086), sym=True), (0, 0.066, 0.93), (0.2, 0.1, 0.1), 0.03)                   # glutes
    A(rcone((0, 0.016, 1.64), (0, 0.004, 1.46), 0.058, 0.066), (0, 0, 1.55), (0.1, 0.1, 0.14), 0.02)
    A(rcone((0.10, 0.018, 1.545), (0.205, 0.0, 1.505), 0.040, 0.050, sym=True), (0, 0.01, 1.52), (0.25, 0.1, 0.08), 0.03)                          # acromial slope                                 # neck stub (head mesh overlaps it)
    # legs
    k = 0.025
    A(rcone((0.108, 0.0, 0.930), (0.104, -0.012, 0.525), 0.102, 0.064, sym=True), (0, 0, 0.72), (0.2, 0.15, 0.25), k)
    A(ellipsoid((0.140, -0.020, 0.760), (0.047, 0.068, 0.170), sym=True, rot=(0, 0, 0)), (0, 0, 0.76), (0.2, 0.15, 0.25), 0.03)      # vastus lateralis
    A(ellipsoid((0.106, -0.062, 0.740), (0.050, 0.040, 0.175), sym=True), (0, -0.06, 0.74), (0.2, 0.15, 0.25), 0.03)                # rectus femoris
    A(ellipsoid((0.106, 0.046, 0.730), (0.054, 0.052, 0.170), sym=True), (0, 0.046, 0.73), (0.2, 0.15, 0.25), 0.03)                 # hamstrings
    A(ellipsoid((0.092, -0.004, 0.790), (0.036, 0.048, 0.140), sym=True), (0, 0, 0.79), (0.2, 0.15, 0.25), 0.03)                    # adductors
    A(ellipsoid((0.104, -0.018, 0.500), (0.058, 0.060, 0.060), sym=True), (0, -0.018, 0.5), (0.2, 0.15, 0.1), 0.02)                 # knee
    A(rcone((0.100, -0.010, 0.510), (0.100, 0.0, 0.110), 0.056, 0.034, sym=True), (0, 0, 0.31), (0.2, 0.15, 0.25), 0.025)           # shin
    A(ellipsoid((0.108, 0.040, 0.395), (0.052, 0.056, 0.115), sym=True), (0, 0.04, 0.395), (0.2, 0.15, 0.2), 0.03)                  # gastrocnemius
    A(ellipsoid((0.094, -0.028, 0.370), (0.028, 0.030, 0.125), sym=True), (0, -0.03, 0.37), (0.2, 0.15, 0.2), 0.025)                # tibialis
    A(ellipsoid((0.100, 0.0, 0.095), (0.040, 0.042, 0.055), sym=True), (0, 0, 0.095), (0.2, 0.15, 0.1), 0.02)                       # ankle
    A(ellipsoid((0.100, -0.060, 0.045), (0.045, 0.105, 0.042), sym=True), (0, -0.06, 0.045), (0.2, 0.2, 0.1), 0.02)                 # foot (hidden in shoe)
    g.F += noise_field(g.F.shape, 2.5, 0.0003, 7)
    return g

def arm_hand():
    g = Grid((0.05, -0.16, 0.62), (0.42, 0.12, 1.58), 0.0013); A = g.add
    S, E, W = SHOULDER, ELBOW, WRIST
    A(ellipsoid((0.226, 0.0, 1.462), (0.058, 0.066, 0.085), rot=(0, 0, -8)), (0.226, 0, 1.46), 0.12, 0.03)                  # deltoid
    A(ellipsoid((0.208, -0.030, 1.470), (0.042, 0.040, 0.062)), (0.208, -0.03, 1.47), 0.1, 0.03)                              # anterior delt
    A(ellipsoid((0.208, 0.035, 1.470), (0.042, 0.040, 0.062)), (0.208, 0.035, 1.47), 0.1, 0.03)                               # posterior delt
    A(rcone(S + (0.005, 0, -0.03), E, 0.062, 0.049), ((S[0]+E[0])/2, 0, (S[2]+E[2])/2), 0.2, 0.03)                               # humerus mass
    A(ellipsoid((0.242, -0.028, 1.340), (0.044, 0.044, 0.092), rot=(0, 0, 6)), (0.242, -0.028, 1.34), 0.12, 0.03)           # biceps
    A(ellipsoid((0.242, 0.034, 1.325), (0.048, 0.050, 0.100), rot=(0, 0, 6)), (0.242, 0.034, 1.325), 0.13, 0.03)            # triceps
    A(ellipsoid(E, (0.046, 0.047, 0.046)), tuple(E), 0.08, 0.02)                                                              # elbow
    A(rcone(E, W, 0.045, 0.029), ((E[0]+W[0])/2, 0, (E[2]+W[2])/2), 0.2, 0.025)                                              # forearm
    A(ellipsoid((E[0] + 0.012, E[1] - 0.018, E[2] - 0.075), (0.034, 0.036, 0.085)), tuple(E + (0.01, -0.018, -0.075)), 0.12, 0.02)  # brachioradialis / flexors
    A(ellipsoid((E[0] + 0.004, E[1] + 0.020, E[2] - 0.06), (0.034, 0.034, 0.075)), tuple(E + (0.004, 0.02, -0.06)), 0.12, 0.02)
    # ---- hand (relaxed, slightly curled). palm faces inward (-x for the left hand)
    P = W + np.array([0.004, 0.0, -0.052])                                                                                    # palm centre
    A(rbox(P, (0.0165, 0.040, 0.050), 0.012), tuple(P), 0.1, 0.012)
    A(ellipsoid(W + (0.0, 0.0, -0.01), (0.030, 0.032, 0.030)), tuple(W), 0.06, 0.01)                                          # wrist blend
    A(ellipsoid(P + (-0.012, -0.034, 0.012), (0.014, 0.020, 0.033), rot=(0, 0, 0)), tuple(P), 0.1, 0.008)                     # thenar (thumb mound)
    kz = P[2] - 0.048                                                                                                         # knuckle line
    fingers = [(-0.0300, 0.044, 0.0100), (-0.0100, 0.049, 0.0105), (0.0105, 0.046, 0.0100), (0.0290, 0.038, 0.0088)]       # (y, length, radius)
    for y, L, r in fingers:
        pos = np.array([P[0], P[1] + y, kz]); ang = 0.0
        for seg, (f, curl) in enumerate(((1.0, 18), (0.62, 34), (0.46, 24))):
            ang += np.radians(curl); d = np.array([-np.sin(ang), 0.0, -np.cos(ang)]); nxt = pos + d * L * f
            A(rcone(pos, nxt, r * (1 - seg * 0.10), r * (1 - (seg + 1) * 0.10)), tuple((pos + nxt) / 2), 0.05, 0.003)
            pos = nxt
    # thumb: from thenar toward down/forward
    pos = P + np.array([-0.012, -0.040, 0.020]); dirs = ((-0.25, -0.50, -0.83), (-0.38, -0.45, -0.80), (-0.52, -0.30, -0.80)); lens = (0.040, 0.032, 0.028)
    for i, (d, L) in enumerate(zip(dirs, lens)):
        d = np.array(d) / np.linalg.norm(d); nxt = pos + d * L
        A(rcone(pos, nxt, 0.0125 - i * 0.0012, 0.0115 - i * 0.0012), tuple((pos + nxt) / 2), 0.05, 0.003); pos = nxt
    g.F += noise_field(g.F.shape, 3.0, 0.00012, 8)
    return g

if __name__ == '__main__':
    import time; t = time.time()
    tl = torso_legs(); ah = arm_hand()
    out = {'body': tl.mesh(), 'arm': ah.mesh()}
    np.savez_compressed(sys.argv[1], **{f'{k}_v': v[0] for k, v in out.items()}, **{f'{k}_f': v[1] for k, v in out.items()})
    print({k: (len(v[0]), len(v[1])) for k, v in out.items()}, round(time.time() - t, 1), 's')
