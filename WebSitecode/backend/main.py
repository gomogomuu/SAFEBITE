from fastapi import FastAPI, UploadFile, File
from ultralytics import YOLO
import shutil
import os
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# middleware 
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load model YOLO
model = YOLO("models/best.pt")

# Database nutrisi
NUTRITION_DB = {
    0: {"name": "Ayam Goreng", "cal": 260},
    1: {"name": "Capcay", "cal": 67},
    2: {"name": "Nasi", "cal": 129},
    3: {"name": "Sayur Bayam", "cal": 36},
    4: {"name": "Sayur Kangkung", "cal": 98},
    5: {"name": "Sayur Sop", "cal": 22},
    6: {"name": "Tahu", "cal": 80},
    7: {"name": "Telur Dadar", "cal": 93},
    8: {"name": "Telur Mata Sapi", "cal": 110},
    9: {"name": "Telur Rebus", "cal": 78},
    10: {"name": "Tempe", "cal": 225},
    11: {"name": "Tumis Buncis", "cal": 65}
}

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    # Temp foto yg baru di upload
    with open("temp.jpg", "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
   
    results = model.predict("temp.jpg")
    
    detections = []
    for r in results:
        for box in r.boxes:
            class_id = int(box.cls[0])
            item = NUTRITION_DB.get(class_id, {"name": "Unknown", "cal": 0})
            detections.append(item)
     
    return {"results": detections}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)