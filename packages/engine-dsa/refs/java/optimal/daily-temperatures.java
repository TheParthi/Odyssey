class Solution {
    public int[] solve(int[] temperatures) {
        int n = temperatures.length;
        int[] wait = new int[n];
        int[] stack = new int[n];
        int sp = 0;
        for (int i = 0; i < n; i++) {
            while (sp > 0 && temperatures[stack[sp - 1]] < temperatures[i]) {
                int top = stack[--sp];
                wait[top] = i - top;
            }
            stack[sp++] = i;
        }
        return wait;
    }
}
