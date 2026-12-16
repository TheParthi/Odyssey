import java.util.*;

class Solution {
    public String[][] solve(String[] strings) {
        Map<String, List<String>> groups = new LinkedHashMap<>();
        for (String s : strings) {
            StringBuilder key = new StringBuilder();
            for (int c = 1; c < s.length(); c++) key.append((s.charAt(c) - s.charAt(c - 1) + 26) % 26).append(',');
            groups.computeIfAbsent(key.toString(), x -> new ArrayList<>()).add(s);
        }
        String[][] out = new String[groups.size()][];
        int i = 0;
        for (List<String> g : groups.values()) out[i++] = g.toArray(new String[0]);
        return out;
    }
}
