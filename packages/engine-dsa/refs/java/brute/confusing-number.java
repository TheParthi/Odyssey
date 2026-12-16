class Solution {
    public boolean solve(int n) {
        String text = String.valueOf(n);
        String from = "01689";
        String to = "01986";
        StringBuilder rotated = new StringBuilder();
        for (int i = text.length() - 1; i >= 0; i--) {
            int j = from.indexOf(text.charAt(i));
            if (j == -1) return false;
            rotated.append(to.charAt(j));
        }
        return Long.parseLong(rotated.toString()) != n;
    }
}
