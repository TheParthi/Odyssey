class Solution {
    public String solve(String color) {
        String hex = "0123456789abcdef";
        StringBuilder out = new StringBuilder("#");
        for (int p = 1; p < 7; p += 2) {
            int value = Integer.parseInt(color.substring(p, p + 2), 16);
            int bestDigit = 0, bestGap = 65536;
            for (int d = 0; d < 16; d++) {
                int gap = (value - d * 17) * (value - d * 17);
                if (gap < bestGap) {
                    bestGap = gap;
                    bestDigit = d;
                }
            }
            out.append(hex.charAt(bestDigit)).append(hex.charAt(bestDigit));
        }
        return out.toString();
    }
}
