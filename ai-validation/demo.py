"""Offline demo for the viva (no API key): the validator catches a bad LLM answer,
the repair loop fixes it, and we print the final pattern + DB records."""
import json
from stitchcraft_ai import generate_pattern
from stitchcraft_ai.render import render_pattern
from stitchcraft_ai.export import estimation_inputs
from tests.helpers import FakeLLM, good_dict

bad = good_dict(); bad["rows"][2]["total_stitches"] = 17      # LLM miscounted round 3
llm = FakeLLM([json.dumps(bad), json.dumps(good_dict())])
r = generate_pattern(llm, "a small ball")
print("Attempt 1 problems fed back to the LLM:\n ", llm.calls[1][1][-1]["content"].split("\n")[1])
print(f"\nSuccess={r.success} after {r.attempts} attempts\n")
print(render_pattern(r.pattern))
print("\nFor the estimator:", estimation_inputs(r.pattern))
