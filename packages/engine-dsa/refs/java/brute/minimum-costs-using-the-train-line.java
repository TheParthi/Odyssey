class Solution {
    int[] reg, exp; int ec, n; long[] best;
    void go(int i, boolean onExpress, long cost) {
        if (i == n) return;
        long viaRegular = cost + reg[i];
        if (best[i] == -1 || viaRegular < best[i]) best[i] = viaRegular;
        go(i + 1, false, viaRegular);
        long viaExpress = cost + (onExpress ? 0 : ec) + exp[i];
        if (viaExpress < best[i]) best[i] = viaExpress;
        go(i + 1, true, viaExpress);
    }
    public int[] solve(int[] regular, int[] express, int expressCost) {
        reg = regular; exp = express; ec = expressCost; n = regular.length;
        best = new long[n]; java.util.Arrays.fill(best, -1);
        go(0, false, 0);
        int[] out = new int[n];
        for (int i = 0; i < n; i++) out[i] = (int) best[i];
        return out;
    }
}
