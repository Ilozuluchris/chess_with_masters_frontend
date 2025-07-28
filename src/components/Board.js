import React, { useState, useRef, useEffect } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';

function Board() {
    // Initialize Chess.js instance using useRef to persist it across renders
    const chess = useRef(new Chess());
    // State to hold the current FEN position
    const [position, setPosition] = useState(chess.current.fen());
    // State to force a re-render for UI updates like player turn or game status
    const [gameStatus, setGameStatus] = useState({
        isGameOver: false,
        isCheckmate: false,
        isDraw: false,
        winner: null,
    });
    // State for responsive board width
    const [boardWidth, setBoardWidth] = useState(window.innerWidth * 0.9);

    // Function to handle piece drops
    function onPieceDrop(sourceSquare, targetSquare) {
        let move = null;
        try {
            // Attempt to make the move
            move = chess.current.move({
                from: sourceSquare,
                to: targetSquare,
                promotion: 'q', // Always promote to queen for simplicity
            });
        } catch (error) {
            // If the move is invalid, log and do not update position
            console.log('Invalid move:', error);
            return false; // Indicate that the move was not successful to react-chessboard
        }

        // If the move was successful, update the position state
        if (move) {
            setPosition(chess.current.fen());
            // Update game status immediately after a valid move
            checkGameStatus();
            return true; // Indicate that the move was successful to react-chessboard
        }
        return false; // Should not reach here if move is null, but for safety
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

    // Effect hook to update game status whenever the position changes
    useEffect(() => {
        // We call checkGameStatus directly in onPieceDrop to ensure immediate update.
        // This useEffect can be used for other side effects if needed,
        // or for more complex game state management not directly tied to onPieceDrop.
        // For simple alerts, handling it right after setPosition in onPieceDrop is often better.
    }, [position]); // Depend on position so this effect runs when position changes

    // Effect hook for responsive board width
    useEffect(() => {
        const handleResize = () => {
            setBoardWidth(Math.min(window.innerWidth * 0.9, 500));
        };

        window.addEventListener('resize', handleResize);
        // Clean up the event listener when the component unmounts
        return () => window.removeEventListener('resize', handleResize);
    }, []); // Empty dependency array means this runs once on mount and cleans up on unmount

    // Render the component
    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-sans">
            {/* Display the current player's turn */}
            <h2 className="text-2xl font-bold mb-4 text-gray-800 rounded-md p-2 bg-white shadow-md">
                Current Player: {chess.current.turn() === 'w' ? 'White' : 'Black'}
            </h2>

            {/* Display game over messages */}
            {gameStatus.isGameOver && (
                <div className="text-xl font-semibold mb-4 text-red-600 bg-yellow-200 p-3 rounded-md shadow-lg">
                    {gameStatus.isCheckmate ? `Checkmate! ${gameStatus.winner} wins!` : 'DRAW!'}
                </div>
            )}

            {/* Render the Chessboard component */}
            <div className="w-full max-w-lg">
                <Chessboard
                    position={position} // The current FEN position
                    onPieceDrop={onPieceDrop} // The callback for when a piece is dropped
                    boardWidth={boardWidth} // Responsive board width
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5', borderRadius: '5px' }}
                    customDarkSquareStyle={{ backgroundColor: '#b58863', borderRadius: '5px' }}
                    customDropSquareStyle={{ boxShadow: 'inset 0 0 1px 1px rgba(255,255,0,0.75)' }}
                />
            </div>
            {/* Tailwind CSS for responsive design - This script tag typically goes in public/index.html not in a React component */}
            <script src="https://cdn.tailwindcss.com"></script>
        </div>
    );
}

export default Board;
