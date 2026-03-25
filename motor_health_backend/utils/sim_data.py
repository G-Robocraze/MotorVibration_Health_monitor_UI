import pandas as pd
import numpy as np
import os

def generate_vibration_data(filepath: str, is_faulty: bool, n_samples: int = 1000, sr: int = 1000):
    t = np.linspace(0, n_samples/sr, n_samples, endpoint=False)
    # Base 50 Hz rotation (e.g. 3000 RPM)
    signal = 0.5 * np.sin(2 * np.pi * 50 * t)
    
    if is_faulty:
        # Add 150 Hz harmonic and random spikes (bearing fault simulated)
        signal += 0.3 * np.sin(2 * np.pi * 150 * t)
        spikes = np.random.choice([0, 1.5, -1.5], size=n_samples, p=[0.95, 0.025, 0.025])
        signal += spikes
        
    # Add ambient noise
    signal += np.random.normal(0, 0.05, n_samples)
    
    df = pd.DataFrame({'time': t, 'amplitude': signal})
    df.to_csv(filepath, index=False)
    print(f"Generated {filepath}")

if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(__file__), "..", "storage", "datasets")
    os.makedirs(out_dir, exist_ok=True)
    generate_vibration_data(os.path.join(out_dir, "demo_normal_1.csv"), is_faulty=False)
    generate_vibration_data(os.path.join(out_dir, "demo_normal_2.csv"), is_faulty=False)
    generate_vibration_data(os.path.join(out_dir, "demo_faulty_1.csv"), is_faulty=True)
