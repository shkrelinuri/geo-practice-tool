"""
Static reference content: the kinds of visual clues experienced GeoGuessr
players and geolocation researchers look for. This is general, publicly
known knowledge (the same categories any geography/travel guide would list)
written out as a structured checklist, not pulled from any specific site.

The frontend renders this as a self-check panel: the user looks at their
own photo, works through each category, writes down what they notice, and
only then reveals the true answer to score themselves.
"""

CATEGORIES = [
    {
        "id": "road_infrastructure",
        "title": "Roads, poles & bollards",
        "prompts": [
            "Which side of the road are vehicles driving/parked on?",
            "What color/shape are the road lines (yellow vs white, dashed style)?",
            "What do utility poles look like (wood vs concrete, transformer placement)?",
            "Any distinctive bollards, guardrails, or curb stones?",
        ],
    },
    {
        "id": "signage_language",
        "title": "Signage & language",
        "prompts": [
            "What language(s) and script appear on signs?",
            "What's the font/style of road signs (shape, border, color scheme)?",
            "Any country-specific sign types (speed limits, place-name signs)?",
        ],
    },
    {
        "id": "architecture",
        "title": "Architecture",
        "prompts": [
            "Roof style/pitch, common building materials (brick, stucco, timber)?",
            "Window shutters, balconies, or other regionally typical features?",
            "General urban planning style (grid layout, dense old-town, suburban)?",
        ],
    },
    {
        "id": "vegetation_climate",
        "title": "Vegetation & climate",
        "prompts": [
            "What kind of trees/plants are visible (palms, conifers, deciduous)?",
            "Does the light/season suggest a hemisphere or climate zone?",
            "Terrain: flat, hilly, coastal, arid?",
        ],
    },
    {
        "id": "vehicles_plates",
        "title": "Vehicles & plates",
        "prompts": [
            "Common car makes/models visible?",
            "License plate shape, color, or visible country codes?",
        ],
    },
    {
        "id": "sun_shadow",
        "title": "Sun position & shadows",
        "prompts": [
            "Shadow direction/length, which can hint at latitude and time of day.",
        ],
    },
    {
        "id": "provenance",
        "title": "Image provenance (before you even look at the scene)",
        "prompts": [
            "Is this a screenshot? Screenshots usually strip EXIF — check for a visible timestamp, app UI, or watermark instead.",
            "Does the image look like a photo of a photo/screen (moire pattern, glare, a visible bezel or frame)? "
            "If so, the EXIF data (if any) describes when/where the *copy* was made, not the original scene.",
            "Any watermark, username, or caption baked into the image that names a place?",
        ],
    },
]


def get_guide():
    return {"categories": CATEGORIES}
