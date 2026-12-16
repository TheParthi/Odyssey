import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        long[] stack = new long[nums.length];
        int top = 0;
        for (int v : nums) {
            stack[top++] = v;
            while (top >= 2 && stack[top - 1] == stack[top - 2]) {
                long t = stack[--top];
                stack[top - 1] += t;
            }
        }
        int[] out = new int[top];
        for (int i = 0; i < top; i++) out[i] = (int) stack[i];
        return out;
    }
}
