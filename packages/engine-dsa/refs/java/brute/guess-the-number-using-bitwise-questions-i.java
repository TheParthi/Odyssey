import java.util.*;

class Solution {
    private int n;

    private int commonSetBits(int num) {
        int v = n & num;
        int c = 0;
        while (v > 0) {
            c += v & 1;
            v >>= 1;
        }
        return c;
    }

    public int solve(int n) {
        this.n = n;
        int total = commonSetBits(1073741823);
        for (int x = 1; x < 1073741824; x++) {
            int ones = 0;
            for (int y = x; y > 0; y >>= 1) ones += y & 1;
            int got = commonSetBits(x);
            if (ones == total && got == total) return x;
        }
        return -1;
    }
}
