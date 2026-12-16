import java.util.*;

class Solution {
    private List<String[]> groups = new ArrayList<>();
    private List<String> out = new ArrayList<>();

    public String[] solve(String s) {
        int i = 0;
        while (i < s.length()) {
            if (s.charAt(i) == '{') {
                int close = s.indexOf('}', i);
                String[] opts = s.substring(i + 1, close).split(",", -1);
                Arrays.sort(opts);
                groups.add(opts);
                i = close + 1;
            } else {
                groups.add(new String[] { String.valueOf(s.charAt(i)) });
                i++;
            }
        }
        walk(0, "");
        return out.toArray(new String[0]);
    }

    private void walk(int g, String path) {
        if (g == groups.size()) { out.add(path); return; }
        for (String c : groups.get(g)) walk(g + 1, path + c);
    }
}
