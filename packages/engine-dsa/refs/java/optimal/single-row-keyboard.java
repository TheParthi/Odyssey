class Solution {
    public int solve(String keyboard, String word) {
        int[] where = new int[128];
        for (int k = 0; k < keyboard.length(); k++) where[keyboard.charAt(k)] = k;
        int at = 0, total = 0;
        for (int i = 0; i < word.length(); i++) {
            int p = where[word.charAt(i)];
            total += Math.abs(p - at);
            at = p;
        }
        return total;
    }
}
