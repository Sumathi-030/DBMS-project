import copy
from stitchcraft_ai.prompts import EXAMPLE
from stitchcraft_ai.schema import Pattern

def good_dict():
    return copy.deepcopy(EXAMPLE)

def good_pattern():
    return Pattern.model_validate(good_dict())


class FakeLLM:
    """Deterministic stand-in for the LLM: returns queued outputs, records calls."""
    def __init__(self, outputs):
        self.outputs, self.calls = list(outputs), []

    def complete(self, system, messages):
        self.calls.append((system, messages))
        return self.outputs.pop(0) if len(self.outputs) > 1 else self.outputs[0]
