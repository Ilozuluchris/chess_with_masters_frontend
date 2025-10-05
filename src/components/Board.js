import React, { useState, useRef, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';

const CHESS_API_WS_URL = 'wss://chess-api.com/v1';

function Board() {
    const [game, setGame] = useState(new Chess());
    const [gameStatus, setGameStatus] = useState({
        isGameOver: false,
        isCheckmate: false,
        isDraw: false,
        winner: null,
    });
    const [boardWidth, setBoardWidth] = useState(Math.min(window.innerWidth * 0.9, 500));
    const [gameMode, setGameMode] = useState('human-vs-human');
    const [isEngineTurn, setIsEngineTurn] = useState(false);
    const [showContinueButton, setShowContinueButton] = useState(false);

    const ws = useRef(null);
    const [wsConnected, setWsConnected] = useState(false);

    const connectWebSocket = () => {
        if (ws.current && (ws.current.readyState === WebSocket.OPEN || ws.current.readyState === WebSocket.CONNECTING)) {
            return;
        }

        ws.current = new WebSocket(CHESS_API_WS_URL);

        ws.current.onopen = () => {
            console.log('WebSocket connection established!');
            setWsConnected(true);
        };

        ws.current.onmessage = (event) => {
            const chessApiMessage = JSON.parse(event.data);
            console.log('Message from Chess API:', chessApiMessage);

            if (chessApiMessage && chessApiMessage.move) {
                setGame(prevGame => {
                    const newGame = new Chess(prevGame.fen());
                    try {
                        newGame.move(chessApiMessage.move);
                        checkGameStatus(newGame);
                        setIsEngineTurn(false);
                        return newGame;
                    } catch (error) {
                        console.error("Error applying engine move:", error);
                        setIsEngineTurn(false);
                        return prevGame;
                    }
                });
            } else if (chessApiMessage.error) {
                console.error("Chess API Error:", chessApiMessage.error);
                setIsEngineTurn(false);
            }
        };

        ws.current.onclose = () => {
            console.log('WebSocket connection closed.');
            setWsConnected(false);
        };

        ws.current.onerror = (error) => {
            console.error('WebSocket error:', error);
            setWsConnected(false);
        };
    };

    useEffect(() => {
        connectWebSocket();
        return () => {
            if (ws.current) {
                ws.current.close();
            }
        };
    }, []);

    useEffect(() => {
        if (!wsConnected && gameMode === 'engine-mode') {
            setShowContinueButton(true);
        } else {
            setShowContinueButton(false);
        }
    }, [wsConnected, gameMode]);

    const checkGameStatus = (currentGame) => {
        const newStatus = {
            isGameOver: currentGame.isGameOver(),
            isCheckmate: currentGame.isCheckmate(),
            isDraw: currentGame.isDraw(),
            winner: null,
        };

        if (newStatus.isCheckmate) {
            newStatus.winner = currentGame.turn() === 'w' ? 'Black' : 'White';
        }
        setGameStatus(newStatus);
    };

    const makeEngineMove = () => {
        if (!wsConnected || gameStatus.isGameOver) {
            console.error("Cannot request engine move. WebSocket not connected or game is over.");
            setIsEngineTurn(false);
            return;
        }

        const message = {
            fen: game.fen(),
            variants: 1
        };

        ws.current.send(JSON.stringify(message));
    };

    function onPieceDrop(sourceSquare, targetSquare) {
        if (isEngineTurn || gameStatus.isGameOver) {
            return false;
        }

        const newGame = new Chess(game.fen());
        let move = null;
        try {
            move = newGame.move({
                from: sourceSquare,
                to: targetSquare,
                promotion: 'q',
            });
        } catch (error) {
            console.log('Invalid move:', error);
            return false;
        }

        if (move) {
            setGame(newGame);
            checkGameStatus(newGame);
            if (gameMode === 'engine-mode') {
                setIsEngineTurn(true);
            }
            return true;
        }
        return false;
    }

    useEffect(() => {
        if (gameMode === 'engine-mode' && isEngineTurn && !gameStatus.isGameOver) {
            const engineRequestTimeout = setTimeout(() => {
                makeEngineMove();
            }, 500);

            return () => clearTimeout(engineRequestTimeout);
        }
    }, [isEngineTurn, gameMode, gameStatus.isGameOver]);

    useEffect(() => {
        const handleResize = () => {
            const size = Math.min(window.innerWidth, window.innerHeight);
            setBoardWidth(size * 0.9);
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const resetGame = () => {
        setGame(new Chess());
        setGameStatus({
            isGameOver: false,
            isCheckmate: false,
            isDraw: false,
            winner: null,
        });
        setIsEngineTurn(false);
        setGameMode('human-vs-human');
    };

    const activateEngineMode = () => {
        if (!wsConnected) {
            alert('WebSocket not connected. Please wait or check your internet connection.');
            return;
        }
        resetGame();
        setGameMode('engine-mode');
        if (game.turn() === 'b') {
            setIsEngineTurn(true);
        }
    };

    const continueEngineMode = () => {
        if (!wsConnected) {
            connectWebSocket();
        }
        setIsEngineTurn(true);
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-sans">
            <h2 className="text-2xl font-bold mb-4 text-gray-800 rounded-md p-2 bg-white shadow-md">
                Current Player: {game.turn() === 'w' ? 'White' : 'Black'}
            </h2>
            {gameMode === 'engine-mode' && !gameStatus.isGameOver && (
                <p className="text-lg font-semibold text-gray-700 mb-2">
                    {isEngineTurn ? 'Engine is thinking...' : 'Your turn to move!'}
                </p>
            )}
            <p className="text-lg mb-2 text-gray-700">
                Mode: <span className="font-semibold">{gameMode === 'human-vs-human' ? 'Human vs. Human' : 'Engine Mode'}</span>
            </p>
            <p className={`text-md mb-2 ${wsConnected ? 'text-green-600' : 'text-red-600'}`}>
                WebSocket Status: {wsConnected ? 'Connected' : 'Disconnected'}
            </p>
            {gameStatus.isGameOver && (
                <div className="text-xl font-semibold mb-4 text-red-600 bg-yellow-200 p-3 rounded-md shadow-lg">
                    {gameStatus.isCheckmate ? `Checkmate! ${gameStatus.winner} wins!` : 'DRAW!'}
                </div>
            )}
            <div className="w-full max-w-lg">
                <Chessboard
                    position={game.fen()}
                    onPieceDrop={onPieceDrop}
                    boardWidth={boardWidth}
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5', borderRadius: '5px' }}
                    customDarkSquareStyle={{ backgroundColor: '#b58863', borderRadius: '5px' }}
                    customDropSquareStyle={{ boxShadow: 'inset 0 0 1px 1px rgba(255,255,0,0.75)' }}
                    arePiecesDraggable={gameMode === 'human-vs-human' || (gameMode === 'engine-mode' && !isEngineTurn && !gameStatus.isGameOver)}
                />
            </div>
            <div className="mt-6 flex space-x-4">
                <button
                    onClick={resetGame}
                    className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-200"
                >
                    Reset Game
                </button>
                {showContinueButton && (
                    <button
                        onClick={continueEngineMode}
                        className="px-6 py-3 bg-yellow-600 text-white font-semibold rounded-lg shadow-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:ring-opacity-75 transition-colors duration-200"
                    >
                        Continue Engine Mode
                    </button>
                )}
                <button
                    onClick={activateEngineMode}
                    disabled={gameMode === 'engine-mode' || !wsConnected}
                    className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Engine Mode
                </button>
            </div>
        </div>
    );
}

export default Board;
