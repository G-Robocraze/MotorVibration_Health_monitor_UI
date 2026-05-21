def derive_severity(health_score: float):
    if health_score >= 90:
        return "Low"
    if health_score >= 70:
        return "Medium"
    if health_score >= 50:
        return "High"
    return "Critical"


def _feature_hint(features: dict):
    vib_rms = float(features.get("vib_rms", 0.0))
    vib_crest = float(features.get("vib_crest_factor", 0.0))
    vib_low = float(features.get("vib_low_band_energy", 0.0))
    audio_energy = float(features.get("audio_energy", 0.0))

    hints = []
    if vib_rms > 0.25:
        hints.append("elevated vibration RMS")
    if vib_crest > 3.0:
        hints.append("high crest factor with impact-like behavior")
    if vib_low > 0.2:
        hints.append("strong low-frequency vibration energy")
    if audio_energy > 10.0:
        hints.append("high acoustic energy")

    if not hints:
        return "general signal feature trends"
    return ", ".join(hints[:3])


def build_recommendation_bundle(predicted_condition: str, features: dict, health_score: float):
    condition = (predicted_condition or "Unknown Anomaly").lower()
    severity = derive_severity(health_score)
    feature_hint = _feature_hint(features)

    title = "General Inspection Suggested"
    summary = "Review the live signal patterns and inspect the motor mechanically before continued operation."
    actions = [
        "Inspect the motor mechanically before extended operation.",
        "Review the latest live signal and FFT plots for abnormal behavior.",
    ]

    if "loose" in condition:
        title = "Loose Mount Suspected"
        summary = "The current model output is consistent with looseness or poor mounting rigidity."
        actions = [
            "Tighten the mounting bolts and fasteners.",
            "Inspect the base frame, clamps, and brackets for looseness.",
            "Run the motor again and compare vibration before and after tightening.",
        ]
    elif "misalignment" in condition or "shaft" in condition:
        title = "Shaft Misalignment Suspected"
        summary = "The current model output indicates possible shaft or coupling misalignment."
        actions = [
            "Check shaft alignment and coupling geometry.",
            "Inspect for bent shaft, uneven shaft rotation, or coupling offset.",
            "Realign the shaft and verify stable operation before normal use.",
        ]
    elif "bearing" in condition:
        title = "Bearing / Lubrication Issue Suspected"
        summary = "The current model output indicates bearing wear or lubrication-related degradation."
        actions = [
            "Inspect the bearing housing and bearing surface condition.",
            "Check lubrication and add oil or grease if lubrication is low or dry.",
            "Plan bearing service or replacement if noise and vibration remain high.",
        ]
    elif "imbalance" in condition:
        title = "Rotor Imbalance Suspected"
        summary = "The current model output indicates possible imbalance in the rotating system."
        actions = [
            "Inspect rotor or coupling balance.",
            "Check rotating mass distribution and load symmetry.",
            "Rebalance the rotating assembly before prolonged operation.",
        ]
    elif "normal" in condition or "idle" in condition:
        title = "Motor Condition Appears Stable"
        summary = "The model currently sees the motor as healthy or near normal."
        actions = [
            "Continue monitoring during normal operation.",
            "Record comparison datasets at the current operating point for baseline history.",
        ]

    explanation = (
        f"The model prediction is based on {feature_hint}. "
        f"Current health score indicates {severity.lower()} maintenance urgency."
    )

    return {
        "title": title,
        "summary": summary,
        "actions": actions,
        "explanation": explanation,
    }
