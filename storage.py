import json
import os
from pathlib import Path

class PaymentStorage:

    def __init__(self):
        project_root = Path(__file__).resolve().parent.parent
        data_folder = project_root / "data"

        data_folder.mkdir(exist_ok=True)

        self.processed_file = data_folder / "processed.json"
        self.attempts_file = data_folder / "attempts.json"

        self.initialize_files()

    def initialize_files(self):
        if not self.processed_file.exists():
            self.write_json(self.processed_file, {})

        if not self.attempts_file.exists():
            self.write_json(self.attempts_file, [])

    def read_json(self, file_path):
        with open(file_path, "r", encoding="utf-8") as file:
            return json.load(file)

    def write_json(self, file_path, data):
        temporary_file = file_path.with_suffix(".tmp")

        with open(temporary_file, "w", encoding="utf-8") as file:
            json.dump(data, file, indent=4)

        os.replace(temporary_file, file_path)

    def load_processed(self):
        data = self.read_json(self.processed_file)

        if not isinstance(data, dict):
            raise ValueError("Processed storage must contain a JSON object")

        return data

    def save_processed(self, event_id, result):
        data = self.load_processed()
        data[event_id] = result
        self.write_json(self.processed_file, data)

    def add_attempt(self, attempt):
        attempts = self.read_json(self.attempts_file)

        if not isinstance(attempts, list):
            raise ValueError("Attempt storage can only contain a JSON array")
        attempts.append(attempt)
        self.write_json(self.attempts_file, attempts)

    def load_attempts(self):
        data = self.read_json(self.attempts_file)

        if not isinstance(data, list):
            raise ValueError("Attempts storage must contain a JSON array")

        return data
