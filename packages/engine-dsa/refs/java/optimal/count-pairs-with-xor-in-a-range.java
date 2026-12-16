import java.util.*;

class Solution {
    static final int B = 15;
    int[][] ch = new int[1][2];
    int[] cnt = new int[1];
    int size = 1;
    public int solve(int[] nums, int low, int high) {
        ch = new int[nums.length * (B + 1) + 2][2];
        cnt = new int[ch.length];
        int total = 0;
        for (int x : nums) {
            total += less(x, high + 1) - less(x, low);
            insert(x);
        }
        return total;
    }
    void insert(int x) {
        int n = 0;
        for (int b = B; b >= 0; b--) {
            int bit = (x >> b) & 1;
            if (ch[n][bit] == 0) ch[n][bit] = size++;
            n = ch[n][bit];
            cnt[n]++;
        }
    }
    int less(int x, int lim) {
        int n = 0, res = 0;
        for (int b = B; b >= 0 && (b == B || n != 0); b--) {
            int xb = (x >> b) & 1, lb = (lim >> b) & 1;
            if (lb == 1) {
                if (ch[n][xb] != 0) res += cnt[ch[n][xb]];
                n = ch[n][xb ^ 1];
            } else n = ch[n][xb];
            if (n == 0) break;
        }
        return res;
    }
}
