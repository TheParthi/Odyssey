import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int n = arr.length;
        int[] left = new int[n], right = new int[n];
        int[] st = new int[n];
        int sp = 0;
        for (int i = 0; i < n; i++) {
            while (sp > 0 && arr[st[sp - 1]] >= arr[i]) sp--;
            left[i] = sp > 0 ? st[sp - 1] : -1;
            st[sp++] = i;
        }
        sp = 0;
        for (int i = n - 1; i >= 0; i--) {
            while (sp > 0 && arr[st[sp - 1]] >= arr[i]) sp--;
            right[i] = sp > 0 ? st[sp - 1] : n;
            st[sp++] = i;
        }
        int[] ans = new int[n + 1];
        for (int i = 0; i < n; i++) {
            int len = right[i] - left[i] - 1;
            ans[len] = Math.max(ans[len], arr[i]);
        }
        for (int len = n - 1; len >= 1; len--) ans[len] = Math.max(ans[len], ans[len + 1]);
        return Arrays.copyOfRange(ans, 1, n + 1);
    }
}
