import java.util.*;

class Solution {
    private Map<String, String> parent = new HashMap<>();
    private Map<String, List<String>> groups = new HashMap<>();
    private String[] words;
    private List<String> res = new ArrayList<>();
    private Deque<String> pick = new ArrayDeque<>();

    private String find(String w) {
        while (!parent.get(w).equals(w)) w = parent.get(w);
        return w;
    }

    public String[] solve(String[][] synonyms, String text) {
        for (String[] p : synonyms) { parent.put(p[0], p[0]); parent.put(p[1], p[1]); }
        for (String[] p : synonyms) parent.put(find(p[0]), find(p[1]));
        for (String w : parent.keySet()) groups.computeIfAbsent(find(w), z -> new ArrayList<>()).add(w);
        for (List<String> l : groups.values()) Collections.sort(l);
        words = text.split(" ", -1);
        build(0);
        Collections.sort(res);
        return res.toArray(new String[0]);
    }

    private void build(int i) {
        if (i == words.length) { res.add(String.join(" ", pick)); return; }
        List<String> options = parent.containsKey(words[i]) ? groups.get(find(words[i])) : List.of(words[i]);
        for (String o : options) {
            pick.addLast(o);
            build(i + 1);
            pick.removeLast();
        }
    }
}
