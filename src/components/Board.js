import React, { useState, useRef, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';

const CHESS_API_WS_URL = 'wss://chess-api.com/v1'; // Define the WebSocket URL

function Board() {
    const chess = useRef(new Chess());
    const [position, setPosition] = useState(chess.current.fen());
    const [gameStatus, setGameStatus] = useState({
        isGameOver: false,
        isCheckmate: false,
        isDraw: false,
        winner: null,
    });
    const [boardWidth, setBoardWidth] = useState(Math.min(window.innerWidth * 0.9, 500));

    const [gameMode, setGameMode] = useState('human-vs-human');
    const [isEngineTurn, setIsEngineTurn] = useState(false);

    // useRef for the WebSocket instance
    const ws = useRef(null);
    const [wsConnected, setWsConnected] = useState(false); // State to track WebSocket connection status

    // --- WebSocket Initialization and Management ---
    useEffect(() => {
        ws.current = new WebSocket(CHESS_API_WS_URL);

        ws.current.onopen = () => {
            console.log('WebSocket connection established!');
            setWsConnected(true);
        };

        ws.current.onmessage = (event) => {
            const chessApiMessage = JSON.parse(event.data);
            console.log('Message from Chess API:', chessApiMessage);

            // Expecting 'move' in the response for a valid move
            if (chessApiMessage && chessApiMessage.move) {
                // Apply the engine's move
                try {
                    chess.current.move(chessApiMessage.move);
                    setPosition(chess.current.fen()); // Update board with engine's move
                    checkGameStatus(); // Check game status after engine move
                    setIsEngineTurn(false); // Engine has made its move, back to human
                } catch (error) {
                    console.error("Error applying engine move:", error);
                    // Handle cases where the move from the API might be invalid for some reason
                    // You might want to revert the engine turn or show an error
                }
            } else if (chessApiMessage.error) {
                console.error("Chess API Error:", chessApiMessage.error);
                //try again b4 setting to humman move
                setIsEngineTurn(false); // Turn human back on if API sends an error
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

        // Cleanup function: Close WebSocket when component unmounts
        return () => {
            if (ws.current) {
                ws.current.close();
            }
        };
    }, []); // Empty dependency array means this effect runs once on mount and cleanup on unmount


    // Function to check and update game status
    const checkGameStatus = () => {
        const currentChess = chess.current;
        const newStatus = {
            isGameOver: currentChess.isGameOver(),
            isCheckmate: currentChess.isCheckmate(),
            isDraw: currentChess.isDraw(),
            winner: null,
        };

        if (newStatus.isCheckmate) {
            newStatus.winner = currentChess.turn() === 'w' ? 'Black' : 'White';
        }

        setGameStatus(newStatus);
    };

    // Refactored: Make the engine move using WebSocket
    const makeEngineMove = () => {
        if (!wsConnected) {
            console.error("WebSocket not connected. Cannot request engine move.");
            setIsEngineTurn(false); // Revert turn to human if WS is not ready
            return;
        }

        // Send the current FEN to the WebSocket API
        const message = {
            fen: chess.current.fen(),
            // You can add more parameters here if the API supports them, e.g., variants for engine strength
            variants: 1 // Request 1 variant for the best move (as per their docs, default is 3)
        };

        ws.current.send(JSON.stringify(message));
        // The move will be applied when the ws.current.onmessage callback fires
    };

    // Function to handle piece drops (human moves)
    function onPieceDrop(sourceSquare, targetSquare) {
        // Prevent human moves if it's the engine's turn in engine mode
        if (isEngineTurn && gameMode === 'engine-mode') {
            return false;
        }

        let move = null;
        try {
            move = chess.current.move({
                from: sourceSquare,
                to: targetSquare,
                promotion: 'q',
            });
        } catch (error) {
            console.log('Invalid move:', error);
            return false;
        }

        if (move) {
            setPosition(chess.current.fen());
            checkGameStatus();

            // If in engine mode, mark it as engine's turn after human move
            if (gameMode === 'engine-mode') {
                setIsEngineTurn(true); // This will trigger the useEffect for the engine's move
            }
            return true;
        }
        return false;
    }

    // Effect for responsive board width
    // useEffect(() => {
    //     const handleResize = () => {
    //         setBoardWidth(Math.min(window.innerWidth * 0.9, 500));
    //     };
    //
    //     window.addEventListener('resize', handleResize);
    //     return () => window.removeEventListener('resize', handleResize);
    // }, []);

    // Effect for triggering engine's turn
    useEffect(() => {
        if (gameMode === 'engine-mode' && isEngineTurn && !gameStatus.isGameOver) {
            // No need for setTimeout here if the API is fast, but it's good for UX.
            // Let's keep a small delay before requesting to the API
            const engineRequestTimeout = setTimeout(() => {
                makeEngineMove(); // Request the engine move via WebSocket
            }, 500);

            return () => clearTimeout(engineRequestTimeout);
        }
    }, [isEngineTurn, gameMode, gameStatus.isGameOver]);

    // Effect for responsive board width
    useEffect(() => {
        const handleResize = () => {
            // Calculate the board size based on the smaller of the window's inner height or width.
            // This keeps the board square and ensures it fits on the screen.
            const size = Math.min(window.innerWidth, window.innerHeight);
            setBoardWidth(size * 0.9); // Set board width to 90% of the smaller dimension
        };

        // Set initial size
        handleResize();

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Function to reset the game
    const resetGame = () => {
        chess.current.reset();
        setPosition(chess.current.fen());
        setGameStatus({
            isGameOver: false,
            isCheckmate: false,
            isDraw: false,
            winner: null,
        });
        setIsEngineTurn(false);
        setGameMode('human-vs-human');
    };

    // Function to switch to engine mode
    const activateEngineMode = () => {
        // Ensure WebSocket is connected before enabling engine mode
        if (!wsConnected) {
            alert('WebSocket not connected. Please wait or check your internet connection.');
            return;
        }
        resetGame();
        setGameMode('engine-mode');
        // If the engine (Black) should move first after reset, and current turn is black:
        if (chess.current.turn() === 'b') {
            setIsEngineTurn(true);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-sans">
            <h2 className="text-2xl font-bold mb-4 text-gray-800 rounded-md p-2 bg-white shadow-md">
                Current Player: {chess.current.turn() === 'w' ? 'White' : 'Black'}
            </h2>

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
                    position={position}
                    onPieceDrop={onPieceDrop}
                    boardWidth={boardWidth}
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5', borderRadius: '5px' }}
                    customDarkSquareStyle={{ backgroundColor: '#b58863', borderRadius: '5px' }}
                    customDropSquareStyle={{ boxShadow: 'inset 0 0 1px 1px rgba(255,255,0,0.75)' }}
                    arePiecesDraggable={gameMode === 'human-vs-human' || (gameMode === 'engine-mode' && !isEngineTurn)}
                />
            </div>

            <div className="mt-6 flex space-x-4">
                <button
                    onClick={resetGame}
                    className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-200"
                >
                    Reset Game
                </button>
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
