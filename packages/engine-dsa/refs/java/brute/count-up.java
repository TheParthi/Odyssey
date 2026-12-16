class Solution {
    public String solve(int N) {
        StringBuilder text = new StringBuilder();
        for (int i = 1; i <= N; i++) {
            if (i > 1) text.append(' ');
            text.append(i);
        }
        return text.toString();
    }
}
