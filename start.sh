#!/usr/bin/env bash
set -e

echo "Starting backend and frontend (installing deps if needed)..."

cd backend
if [ ! -d node_modules ]; then
  echo "Installing backend dependencies..."
  npm install
fi
npm run dev &
BACKEND_PID=$!

cd ../frontend
if [ ! -d node_modules ]; then
  echo "Installing frontend dependencies..."
  npm install
fi
npm run dev &
FRONTEND_PID=$!

echo "Both processes started. Backend PID=$BACKEND_PID Frontend PID=$FRONTEND_PID"

wait $BACKEND_PID $FRONTEND_PID
