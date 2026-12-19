from fastapi import APIRouter

from app.api.v1.routes import (
    agent,
    auth,
    books,
    connections,
    covers,
    deck,
    fragments,
    health,
    home,
    reading,
    reports,
    search,
    users,
)

api_router = APIRouter()
api_router.include_router(health.router, prefix="/health", tags=["health"])
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(books.router)
api_router.include_router(fragments.router)
api_router.include_router(connections.router)
api_router.include_router(home.router)
api_router.include_router(deck.router)
api_router.include_router(search.router)
api_router.include_router(reading.router)
api_router.include_router(reports.router)
api_router.include_router(agent.router)
api_router.include_router(covers.router)
