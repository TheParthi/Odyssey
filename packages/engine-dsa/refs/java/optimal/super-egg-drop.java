class Solution {
    public int solve(int eggs, int floors) {
        long[] cover = new long[eggs + 1];
        int moves = 0;
        while (cover[eggs] < floors) {
            moves++;
            for (int e = eggs; e >= 1; e--) cover[e] = cover[e] + cover[e - 1] + 1;
        }
        return moves;
    }
}
