import React, {useState, useRef, useEffect} from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';

function Board() {
    const [position, setPosition] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const chess = useRef(new Chess()); // Create a persistent Chess game instance using useRef

    function onPieceDrop(sourceSquare, targetSquare) {
        const move = {
            from: sourceSquare,
            to: targetSquare,
            promotion: 'q',
        };

        try {
            const newMove = chess.current.move(move); // Access the current Chess instance using .current

            if (newMove) {
                setPosition(chess.current.fen());
            }
        } catch (error) {
            console.log('Invalid move:', error);
        }
    }

    useEffect(() => {
        if (chess.current.isGameOver()) {
            if (chess.current.isCheckmate()) {
                const winner = chess.current.turn() === 'w' ? 'Black' : 'White';
                alert(`Checkmate! ${winner} wins!`); //@todo alert is showing up before piece drops
            } else {
                alert('DRAW');
            }
        }
    }, [position]);


    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-inter">
            {/* Display the current player's turn */}
            <h2 className="text-2xl font-bold mb-4 text-gray-800 rounded-md p-2 bg-white shadow-md">
                Current Player: {chess.current.turn() === 'w' ? 'White' : 'Black'}
            </h2>
            {/* Render the Chessboard component */}
            <div className="w-full max-w-lg">
                <Chessboard
                    position={position} // The current FEN position
                    onPieceDrop={onPieceDrop} // The callback for when a piece is dropped
                    boardWidth={Math.min(window.innerWidth * 0.9, 500)} // Responsive board width
                    customLightSquareStyle={{ backgroundColor: '#f0d9b5', borderRadius: '5px' }}
                    customDarkSquareStyle={{ backgroundColor: '#b58863', borderRadius: '5px' }}
                    customDropSquareStyle={{ boxShadow: 'inset 0 0 1px 1px rgba(255,255,0,0.75)' }}
                />
            </div>
            {/* Tailwind CSS for responsive design */}
            <script src="https://cdn.tailwindcss.com"></script>
        </div>
    );
}

export default Board;
