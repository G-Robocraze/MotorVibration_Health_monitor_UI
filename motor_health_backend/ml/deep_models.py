def unavailable_deep_model(model_type: str):
    raise ValueError(
        f"{model_type} is reserved for stage-2/stage-3 implementation. "
        "This USB-first restructure currently enables the classical ML baseline first."
    )
