import java.util.*;

class Solution {
    private String word;
    private List<String> res = new ArrayList<>();

    public String[] solve(String word) {
        this.word = word;
        go(0, "", 0);
        Collections.sort(res);
        return res.toArray(new String[0]);
    }

    private void go(int i, String cur, int count) {
        if (i == word.length()) { res.add(count > 0 ? cur + count : cur); return; }
        go(i + 1, cur, count + 1);
        go(i + 1, cur + (count > 0 ? String.valueOf(count) : "") + word.charAt(i), 0);
    }
}
