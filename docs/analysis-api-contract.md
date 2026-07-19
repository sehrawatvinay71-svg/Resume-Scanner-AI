# Resume analysis API contract

This contract is the boundary between the React client, the Node API, and the
Python feature-extraction service. The scoring model will be connected after
the feature pipeline is stable and trained.

## Public Node endpoint

`POST /api/analyze`

Content type: `multipart/form-data`

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `resume` | File | Yes | PDF or DOCX, maximum size configured by `MAX_RESUME_SIZE_MB` |
| `jobDescription` | String | Yes | Non-empty job description text |

## Temporary response before a scoring model exists

```json
{
  "analysisId": "MongoDB document id",
  "status": "features_ready",
  "score": null,
  "modelVersion": null,
  "features": {
    "resumeSkills": [],
    "jobSkills": [],
    "exactMatches": [],
    "fuzzyMatches": [],
    "missingSkills": [],
    "semanticSimilarity": null,
    "candidateExperienceYears": null,
    "requiredExperienceYears": null,
    "experienceGapYears": null,
    "candidateTitles": [],
    "targetTitles": [],
    "candidateEducation": [],
    "requiredEducation": []
  },
  "suggestions": []
}
```

`score` must remain `null` until a trained and versioned model produces it.
OpenAI suggestions will be added after the scoring-model boundary; OpenAI will
not calculate the score.

## Internal Python endpoint

`POST /analyze/features`

Node forwards the same `resume` and `jobDescription` fields. Python returns
anonymised extracted information and the stable feature object. Raw resume text
must not be returned to Node or stored in MongoDB.

## Expected errors

| Status | Meaning |
| --- | --- |
| `400` | Missing file or job description |
| `413` | Resume exceeds the configured size limit |
| `415` | Unsupported or invalid file type |
| `422` | File accepted but text could not be extracted |
| `502` | Python service failed or returned an invalid response |
| `504` | Python service timed out |

