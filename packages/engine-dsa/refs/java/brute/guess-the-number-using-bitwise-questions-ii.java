import java.util.*;

class Judge {
    private int n;
    Judge(int secret) { n = secret; }
    int commonBits(int num) {
        int same = 6 - Integer.bitCount(n ^ num);
        n ^= num;
        return same;
    }
}

class Solution {
    public int solve(int secret) {
        Judge judge = new Judge(secret);
        for (int c = 0; c < 64; c++) {
            int hits = judge.commonBits(c);
            judge.commonBits(c);
            if (hits == 6) return c;
        }
        return -1;
    }
}
