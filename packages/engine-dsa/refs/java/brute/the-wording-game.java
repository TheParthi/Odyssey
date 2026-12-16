class Solution {
    String[][] lists;
    boolean wins(String word, int player) {
        for (String w : lists[player]) {
            if (w.compareTo(word) > 0 && (w.charAt(0) == word.charAt(0) || w.charAt(0) == word.charAt(0) + 1)) {
                if (!wins(w, 1 - player)) return true;
            }
        }
        return false;
    }
    public boolean solve(String[] a, String[] b) { lists = new String[][] {a, b}; return !wins(a[0], 1); }
}
