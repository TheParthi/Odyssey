import java.util.*;

class Solution {
    private static final long MOD = 1000000007L;
    private List<Integer> rows = new ArrayList<>();
    private int width, height;
    private int[] bricks;

    public int solve(int height, int width, int[] bricks) {
        this.height = height;
        this.width = width;
        this.bricks = bricks;
        build(0, 0);
        return (int) (stack(0, 0) % MOD);
    }

    private void build(int pos, int mask) {
        if (pos == width) {
            rows.add(mask);
            return;
        }
        for (int b : bricks)
            if (pos + b <= width) build(pos + b, pos + b < width ? mask | (1 << (pos + b)) : mask);
    }

    private long stack(int level, int below) {
        if (level == height) return 1;
        long ways = 0;
        for (int row : rows) if ((row & below) == 0) ways = (ways + stack(level + 1, row)) % MOD;
        return ways;
    }
}
