import java.util.*;

class Solution {
    public int solve(int[] arr) {
        final long MOD = 1_000_000_007L;
        int n = arr.length;
        int[] left = new int[n], right = new int[n];
        int[] stack = new int[n];
        int top = 0;
        for (int i = 0; i < n; i++) {
            while (top > 0 && arr[stack[top - 1]] > arr[i]) top--;
            left[i] = top > 0 ? i - stack[top - 1] : i + 1;
            stack[top++] = i;
        }
        top = 0;
        for (int i = n - 1; i >= 0; i--) {
            while (top > 0 && arr[stack[top - 1]] >= arr[i]) top--;
            right[i] = top > 0 ? stack[top - 1] - i : n - i;
            stack[top++] = i;
        }
        long total = 0;
        for (int i = 0; i < n; i++) total = (total + (long) arr[i] * left[i] % MOD * right[i]) % MOD;
        return (int) total;
    }
}
