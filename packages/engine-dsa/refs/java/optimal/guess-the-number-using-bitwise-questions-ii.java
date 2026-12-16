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
        int ans = 0;
        for (int i = 0; i < 6; i++) {
            int a = judge.commonBits(1 << i);
            int b = judge.commonBits(1 << i);
            if (a > b) ans |= 1 << i;
        }
        return ans;
    }
}
