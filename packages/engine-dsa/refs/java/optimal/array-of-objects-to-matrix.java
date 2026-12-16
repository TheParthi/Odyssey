import java.util.*;

class Solution {
    private final TreeSet<String> seen = new TreeSet<>();

    @SuppressWarnings("unchecked")
    public Object solve(Object arr) {
        List<LinkedHashMap<String, Object>> flat = new ArrayList<>();
        for (Object item : (List<Object>) arr) {
            LinkedHashMap<String, Object> row = new LinkedHashMap<>();
            walk(item, "", row);
            flat.add(row);
        }
        List<Object> cols = new ArrayList<>(seen);
        List<Object> matrix = new ArrayList<>();
        matrix.add(cols);
        for (LinkedHashMap<String, Object> r : flat) {
            List<Object> line = new ArrayList<>();
            for (Object c : cols) line.add(r.containsKey(c) ? r.get(c) : "");
            matrix.add(line);
        }
        return matrix;
    }

    @SuppressWarnings("unchecked")
    private void walk(Object v, String path, LinkedHashMap<String, Object> row) {
        if (v instanceof Map) {
            for (Map.Entry<String, Object> e : ((Map<String, Object>) v).entrySet()) {
                walk(e.getValue(), path.isEmpty() ? e.getKey() : path + "." + e.getKey(), row);
            }
            return;
        }
        if (v instanceof List) {
            List<Object> l = (List<Object>) v;
            for (int i = 0; i < l.size(); i++) {
                String k = String.valueOf(i);
                walk(l.get(i), path.isEmpty() ? k : path + "." + k, row);
            }
            return;
        }
        row.put(path, v);
        seen.add(path);
    }
}
