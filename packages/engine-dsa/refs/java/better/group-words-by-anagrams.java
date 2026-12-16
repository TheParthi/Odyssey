import java.util.*;

class Solution {
    public String[][] solve(String[] strs) {
        Map<String, List<String>> groups = new LinkedHashMap<>();
        for (String s : strs) {
            char[] c = s.toCharArray();
            Arrays.sort(c);
            String key = new String(c);
            groups.computeIfAbsent(key, x -> new ArrayList<>()).add(s);
        }
        String[][] result = new String[groups.size()][];
        int i = 0;
        for (List<String> g : groups.values()) {
            result[i++] = g.toArray(new String[0]);
        }
        return result;
    }
}
