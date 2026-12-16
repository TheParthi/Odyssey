class Solution {
    private boolean moverWins(int m) {
        boolean hasMove = false;
        for (int f = 2; f < m; f++) {
            if (m % f == 0) {
                hasMove = true;
                boolean next = moverWins(f);
                if (!next) return true;
            }
        }
        return !hasMove;
    }

    public String solve(int n) {
        return moverWins(n) ? "William" : "Jax";
    }
}
