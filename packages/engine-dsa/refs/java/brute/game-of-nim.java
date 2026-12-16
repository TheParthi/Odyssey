class Solution {
    private boolean canWin(int[] state) {
        for (int i = 0; i < state.length; i++) {
            for (int take = 1; take <= state[i]; take++) {
                state[i] -= take;
                boolean next = canWin(state);
                state[i] += take;
                if (!next) return true;
            }
        }
        return false;
    }

    public boolean solve(int[] piles) {
        return canWin(piles.clone());
    }
}
