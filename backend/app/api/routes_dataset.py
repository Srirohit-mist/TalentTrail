"""
Dataset Upload & Management API Routes
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
import io
from backend.app.services.dataset_service import dataset_service

router = APIRouter(prefix="/dataset", tags=["Dataset Management"])


@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV datasets are supported.")
    
    content = await file.read()
    success, msg = dataset_service.load_user_csv(io.BytesIO(content))
    if not success:
        raise HTTPException(status_code=422, detail=msg)
    
    return {
        "message": msg,
        "total_records": len(dataset_service.get_df()),
        "quality": dataset_service.get_quality()
    }


@router.post("/reset")
def reset_dataset():
    dataset_service.load_default()
    return {
        "message": "Reset to default demonstration dataset.",
        "total_records": len(dataset_service.get_df())
    }
