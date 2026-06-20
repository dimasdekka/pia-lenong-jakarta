# Developer Skill Guide: design-taste-frontend

## Purpose
This document provides reference guidelines for utilizing the `design-taste-frontend` skill in the development of the **Pia Lenong Purchasing and Transaction Documentation System**.

The `design-taste-frontend` skill allows us to sync our local component library and UI layouts directly to a Claude Design system project. This keeps design and development aligned in a rapid prototyping environment (RAD).

---

## 1. Skill Setup & Execution
The skill was installed using:
```bash
npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"
```

To invoke this skill, run:
```json
{
  "skill": "design-taste-frontend",
  "args": "<arguments>"
}
```

### 1.1. Common Commands
1. **List Active Design Projects**:
   Find existing design projects you have access to:
   ```json
   {
     "skill": "design-taste-frontend",
     "args": "list_projects"
   }
   ```

2. **Sync / Push to a Specific Project**:
   Sync your local workspace/components to a target project ID:
   ```json
   {
     "skill": "design-taste-frontend",
     "args": "--project <PROJECT_UUID>"
   }
   ```

3. **Create a New Project and Sync**:
   Omit the `--project` flag to create a brand new Claude Design project and sync current workspace:
   ```json
   {
     "skill": "design-taste-frontend",
     "args": ""
   }
   ```

---

## 2. Component Design & Preview Documentation
The Design System pane automatically generates card indexes from preview HTML comments. To register a preview card, include a `<!-- @dsCard ... -->` comment as the first line of your preview or component spec file.

### 2.1. Example `@dsCard` Spec:
```html
<!-- @dsCard group="Forms" name="Purchase Request Form" subtitle="Staff form for requesting inventory items" -->
<div class="p-6 bg-white rounded-lg shadow-md max-w-lg">
  <h2 class="text-xl font-bold mb-4">Buat Permintaan Pembelian</h2>
  <!-- Form inputs here -->
</div>
```

---

## 3. Best Practices for This Project
1. **Component Modularization**: Place components under `src/components/` and their respective previews/stories in the same folder or in `src/previews/`.
2. **Visual Consistency**: Sync UI components regularly during the *User Design Phase* of our RAD cycle.
3. **Clean Tailwind Styles**: Stick to a consistent palette fitting the "Pia Lenong Jakarta" brand (traditional yet clean bakery business, warm tones, professional administration).
