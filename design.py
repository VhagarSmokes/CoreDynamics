"""Regenerate the reference STEP with python design.py (requires cadquery)."""
import cadquery as cq

def roller(face=2400, diameter=500, shaft=120, extension=200):
    shaft_body = cq.Workplane("YZ").workplane(offset=-extension).circle(shaft/2).extrude(face+2*extension)
    return shaft_body.union(cq.Workplane("YZ").circle(diameter/2).extrude(face))

if __name__ == "__main__":
    part = roller()
    part.val().exportStep("Roller.step")
    imported = cq.importers.importStep("Roller.step").val()
    assert imported.isValid() and len(imported.Solids()) == 1
    assert abs(imported.Volume()-part.val().Volume()) < 0.01
    print(imported.Volume()*7.85e-6)
