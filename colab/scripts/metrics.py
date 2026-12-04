"""Forecast accuracy measures for aligned store-week observations."""

import numpy as np


# Check that both inputs contain usable sales values
def _validate_inputs(actual, prediction):
    actual = np.asarray(actual, dtype=float)
    prediction = np.asarray(prediction, dtype=float)
    if actual.ndim != 1 or prediction.ndim != 1:
        raise ValueError("Actual and prediction must be one-dimensional")
    if actual.size == 0 or actual.size != prediction.size:
        raise ValueError("Inputs must be non-empty and have the same length")
    if not np.isfinite(actual).all() or not np.isfinite(prediction).all():
        raise ValueError("Inputs must not contain missing or infinite values")
    if (actual < 0).any():
        raise ValueError("Actual sales must be non-negative")
    return actual, prediction


# Return mean absolute error in sales units
def mae(actual, prediction):
    actual, prediction = _validate_inputs(actual, prediction)
    return float(np.mean(np.abs(prediction - actual)))


# Return WAPE as a percentage, or NaN when total actual sales are zero
def wape(actual, prediction):
    actual, prediction = _validate_inputs(actual, prediction)
    total_actual = actual.sum()
    if total_actual == 0:
        return float("nan")
    return float(100 * np.sum(np.abs(prediction - actual)) / total_actual)


# Return root mean squared error in sales units
def rmse(actual, prediction):
    actual, prediction = _validate_inputs(actual, prediction)
    return float(np.sqrt(np.mean((prediction - actual) ** 2)))


# Return mean signed error, with positive values indicating overprediction
def bias(actual, prediction):
    actual, prediction = _validate_inputs(actual, prediction)
    return float(np.mean(prediction - actual))
