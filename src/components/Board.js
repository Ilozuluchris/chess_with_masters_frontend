import React, { useState, useRef, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';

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

    // New state for game mode: 'human-vs-human' or 'human-vs-engine'
    const [gameMode, setGameMode] = useState('human-vs-human');
    const [isEngineTurn, setIsEngineTurn] = useState(false); // To manage engine's turn

    // Function to handle piece drops
    function onPieceDrop(sourceSquare, targetSquare) {
        let move = null;
        try {
            move = chess.current.move({
                from: sourceSquare,
                to: targetSquare,
                promotion: 'q', // Always promote to queen for simplicity
            });
        } catch (error) {
            console.log('Invalid move:', error);
            return false;
        }

        if (move) {
            setPosition(chess.current.fen());
            checkGameStatus();

            // If in engine mode, mark it as engine's turn after human move
            if (gameMode === 'human-vs-engine') {
                setIsEngineTurn(true);
            }
            return true;
        }
        return false;
    }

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

    // Effect for responsive board width
    useEffect(() => {
        const handleResize = () => {
            setBoardWidth(Math.min(window.innerWidth * 0.9, 500));
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Effect for engine's turn logic
    useEffect(() => {
        if (gameMode === 'human-vs-engine' && isEngineTurn && !gameStatus.isGameOver) {
            // Simulate engine thinking time (optional, but good for UX)
            const engineMoveTimeout = setTimeout(() => {
                const possibleMoves = chess.current.moves();

                if (possibleMoves.length === 0) {
                    return; // No moves left, game is over (should be caught by isGameOver)
                }

                // For a very basic engine, just pick a random legal move
                const randomMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];

                try {
                    chess.current.move(randomMove);
                    setPosition(chess.current.fen());
                    checkGameStatus();
                    setIsEngineTurn(false); // Engine has made its move, back to human
                } catch (error) {
                    console.error("Engine tried to make an invalid move:", error);
                    // This ideally shouldn't happen if moves() returns valid moves
                }
            }, 500); // 500ms delay for engine "thinking"

            return () => clearTimeout(engineMoveTimeout); // Cleanup timeout
        }
    }, [isEngineTurn, gameMode, gameStatus.isGameOver, position]); // Depend on these to trigger engine's turn

    // Function to reset the game
    const resetGame = () => {
        chess.current.reset(); // Reset the chess.js board
        setPosition(chess.current.fen()); // Update React state to reflect initial position
        setGameStatus({
            isGameOver: false,
            isCheckmate: false,
            isDraw: false,
            winner: null,
        });
        setIsEngineTurn(false); // Reset engine turn state
        setGameMode('human-vs-human'); // Default back to human vs human
    };

    // Function to switch to engine mode
    const playVsEngine = () => {
        resetGame(); // Reset game before starting new mode
        setGameMode('human-vs-engine');
        // If engine is to play first (e.g., as Black), you might need to
        // setIsEngineTurn(true) if it's currently Black's turn (e.g., white human plays first)
        // For simplicity, we'll assume human plays as White first.
    };


    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-sans">
            {/* Display the current player's turn */}
            <h2 className="text-2xl font-bold mb-4 text-gray-800 rounded-md p-2 bg-white shadow-md">
                Current Player: {chess.current.turn() === 'w' ? 'White' : 'Black'}
            </h2>

            {/* Display game mode */}
            <p className="text-lg mb-2 text-gray-700">Mode: <span className="font-semibold">{gameMode === 'human-vs-human' ? 'Human vs. Human' : 'Human vs. Engine'}</span></p>


            {/* Display game over messages */}
            {gameStatus.isGameOver && (
                <div className="text-xl font-semibold mb-4 text-red-600 bg-yellow-200 p-3 rounded-md shadow-lg">
                    {gameStatus.isCheckmate ? `Checkmate! ${gameStatus.winner} wins!` : 'DRAW!'}
                </div>
            )}

            {/* Render the Chessboard component */}
            <div className="w-full max-w-lg">
                <Chessboard
                    position={position}
                    onPieceDrop={onPieceDrop}
                    boardWidth={boardWidth}
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5', borderRadius: '5px' }}
                    customDarkSquareStyle={{ backgroundColor: '#b58863', borderRadius: '5px' }}
                    customDropSquareStyle={{ boxShadow: 'inset 0 0 1px 1px rgba(255,255,0,0.75)' }}
                    // Disable user interaction if it's the engine's turn
                    arePiecesDraggable={gameMode === 'human-vs-human' || !isEngineTurn}
                />
            </div>

            {/* Game Control Buttons */}
            <div className="mt-6 flex space-x-4">
                <button
                    onClick={resetGame}
                    className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-75 transition-colors duration-200"
                >
                    Reset Game
                </button>
                <button
                    onClick={playVsEngine}
                    disabled={gameMode === 'human-vs-engine'} // Disable if already in engine mode
                    className="px-6 py-3 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-opacity-75 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Play vs. Engine
                </button>
            </div>
        </div>
    );
}

export default Board;
