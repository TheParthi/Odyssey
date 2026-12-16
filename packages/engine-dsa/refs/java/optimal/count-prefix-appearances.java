import java.util.*;

class Solution {
    public int[] solve(String s) {
        int n = s.length();
        if (n == 0) return new int[0];
        int[] z = new int[n];
        z[0] = n;
        int l = 0, r = 0;
        for (int i = 1; i < n; i++) {
            if (i < r) z[i] = Math.min(r - i, z[i - l]);
            while (i + z[i] < n && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
            if (i + z[i] > r) { l = i; r = i + z[i]; }
        }
        int[] cnt = new int[n + 2];
        for (int k = 0; k < n; k++) cnt[z[k]]++;
        for (int len = n - 1; len >= 1; len--) cnt[len] += cnt[len + 1];
        return Arrays.copyOfRange(cnt, 1, n + 1);
    }
}
