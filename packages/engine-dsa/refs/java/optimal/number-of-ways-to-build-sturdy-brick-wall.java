import java.util.*;

class Solution {
    List<Integer> rows = new ArrayList<>();
    int width;
    int[] bricks;

    void build(int pos, int mask) {
        if (pos == width) {
            rows.add(mask);
            return;
        }
        for (int b : bricks) {
            if (pos + b <= width) build(pos + b, pos + b < width ? mask | (1 << (pos + b)) : mask);
        }
    }

    public int solve(int height, int width, int[] bricks) {
        final long MOD = 1000000007L;
        this.width = width;
        this.bricks = bricks;
        build(0, 0);
        int r = rows.size();
        long[] ways = new long[r];
        Arrays.fill(ways, 1);
        for (int level = 1; level < height; level++) {
            long[] next = new long[r];
            for (int a = 0; a < r; a++)
                for (int c = 0; c < r; c++)
                    if ((rows.get(a) & rows.get(c)) == 0) next[c] = (next[c] + ways[a]) % MOD;
            ways = next;
        }
        long s = 0;
        for (long w : ways) s = (s + w) % MOD;
        return (int) s;
    }
}
