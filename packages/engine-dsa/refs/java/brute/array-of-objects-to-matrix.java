import java.util.*;

class Solution {
    List<Object> cols = new ArrayList<>();
    @SuppressWarnings("unchecked")
    void collect(Object v, String path) {
        if (v instanceof Map) {
            for (Map.Entry<String, Object> e : ((Map<String, Object>) v).entrySet())
                collect(e.getValue(), path.isEmpty() ? e.getKey() : path + "." + e.getKey());
            return;
        }
        if (v instanceof List) {
            List<Object> l = (List<Object>) v;
            for (int i = 0; i < l.size(); i++) collect(l.get(i), path.isEmpty() ? String.valueOf(i) : path + "." + i);
            return;
        }
        if (!cols.contains(path)) cols.add(path);
    }
    @SuppressWarnings("unchecked")
    public Object solve(Object arr) {
        List<Object> items = (List<Object>) arr;
        for (Object item : items) collect(item, "");
        cols.sort((a, b) -> ((String) a).compareTo((String) b));
        List<Object> matrix = new ArrayList<>();
        matrix.add(cols);
        for (Object item : items) {
            List<Object> row = new ArrayList<>();
            for (Object col : cols) {
                Object cur = item;
                boolean missing = false;
                for (String key : ((String) col).split("\\.", -1)) {
                    if (missing) break;
                    if (cur instanceof Map && ((Map<String, Object>) cur).containsKey(key)) cur = ((Map<String, Object>) cur).get(key);
                    else if (cur instanceof List && key.matches("\\d+") && Integer.parseInt(key) < ((List<Object>) cur).size()) cur = ((List<Object>) cur).get(Integer.parseInt(key));
                    else missing = true;
                }
                row.add(missing || cur instanceof Map || cur instanceof List ? "" : cur);
            }
            matrix.add(row);
        }
        return matrix;
    }
}
