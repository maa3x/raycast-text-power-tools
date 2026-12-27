import { MAX_LOREM_COUNT, parseCount } from "../params";
import {
  FAKE_LOCALE_OPTIONS,
  FakeDateTimeField,
  FakeGender,
  FakeInternetField,
  FakeLocationField,
  FakePersonField,
  FakeThingsTextField,
  generateFakeDateTime,
  generateFakeInternet,
  generateFakeLocation,
  generateFakePerson,
  generateFakeThingsText,
} from "../transforms/generateFaker";
import { CommandDefinition } from "../types";

export const generateFakePersonCommand: CommandDefinition = {
  id: "textPowerTools.generateFakePerson",
  cliName: "cmd-generate-fake-person",
  title: "Generate Fake Person",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["faker", "fake", "person", "name", "first", "middle", "last", "title"],
  parameters: [
    {
      name: "field",
      label: "Field",
      type: "select",
      defaultValue: "fullName",
      requireInlineSelection: true,
      options: [
        { title: "Full Name", value: "fullName" },
        { title: "First Name", value: "firstName" },
        { title: "Middle Name", value: "middleName" },
        { title: "Last Name", value: "lastName" },
        { title: "Title / Prefix", value: "title" },
      ],
    },
    {
      name: "gender",
      label: "Gender",
      type: "select",
      defaultValue: "any",
      options: [
        { title: "Any", value: "any" },
        { title: "Male", value: "male" },
        { title: "Female", value: "female" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    {
      name: "locale",
      label: "Locale",
      type: "select",
      defaultValue: "en",
      inline: false,
      options: FAKE_LOCALE_OPTIONS,
    },
  ],
  execute: (ctx) => ({
    output: generateFakePerson(
      (ctx.params.field as FakePersonField) || "fullName",
      (ctx.params.gender as FakeGender) || "any",
      parseCount(ctx.params.count, 5),
      ctx.params.locale || "en",
    ),
  }),
};

export const generateFakeLocationCommand: CommandDefinition = {
  id: "textPowerTools.generateFakeLocation",
  cliName: "cmd-generate-fake-location",
  title: "Generate Fake Location",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["faker", "fake", "location", "address", "city", "country", "phone", "zip", "coordinates", "gps"],
  parameters: [
    {
      name: "field",
      label: "Field",
      type: "select",
      defaultValue: "city",
      requireInlineSelection: true,
      options: [
        { title: "Continent", value: "continent" },
        { title: "Country", value: "country" },
        { title: "Country Code", value: "countryCode" },
        { title: "State / Region", value: "state" },
        { title: "City", value: "city" },
        { title: "District / County", value: "district" },
        { title: "Street Address", value: "address" },
        { title: "ZIP / Postal Code", value: "zipCode" },
        { title: "Phone Number", value: "phoneNumber" },
        { title: "Coordinates (Global)", value: "coordinatesGlobal" },
        { title: "Coordinates (Africa)", value: "coordinatesAfrica" },
        { title: "Coordinates (Asia)", value: "coordinatesAsia" },
        { title: "Coordinates (Europe)", value: "coordinatesEurope" },
        { title: "Coordinates (North America)", value: "coordinatesNorthAmerica" },
        { title: "Coordinates (South America)", value: "coordinatesSouthAmerica" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
  ],
  execute: (ctx) => ({
    output: generateFakeLocation((ctx.params.field as FakeLocationField) || "city", parseCount(ctx.params.count, 5)),
  }),
};

export const generateFakeInternetCommand: CommandDefinition = {
  id: "textPowerTools.generateFakeInternet",
  cliName: "cmd-generate-fake-internet",
  title: "Generate Fake Internet Data",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["faker", "fake", "internet", "ipv4", "ipv6", "domain", "email", "username", "filepath", "url"],
  parameters: [
    {
      name: "field",
      label: "Field",
      type: "select",
      defaultValue: "email",
      requireInlineSelection: true,
      options: [
        { title: "IPv4 Address", value: "ipv4" },
        { title: "IPv6 Address", value: "ipv6" },
        { title: "Domain", value: "domain" },
        { title: "Email", value: "email" },
        { title: "Username", value: "username" },
        { title: "File Path", value: "filepath" },
        { title: "URL", value: "url" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
  ],
  execute: (ctx) => ({
    output: generateFakeInternet((ctx.params.field as FakeInternetField) || "email", parseCount(ctx.params.count, 5)),
  }),
};

export const generateFakeDateTimeCommand: CommandDefinition = {
  id: "textPowerTools.generateFakeDateTime",
  cliName: "cmd-generate-fake-date-time",
  title: "Generate Fake Date / Time",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["faker", "fake", "date", "time", "timezone", "weekday", "month", "calendar"],
  parameters: [
    {
      name: "field",
      label: "Field",
      type: "select",
      defaultValue: "date",
      requireInlineSelection: true,
      options: [
        { title: "Date (YYYY-MM-DD)", value: "date" },
        { title: "Time (12-hour)", value: "time12" },
        { title: "Time (24-hour)", value: "time24" },
        { title: "Timezone", value: "timezone" },
        { title: "Weekday (short)", value: "weekdayShort" },
        { title: "Weekday (long)", value: "weekdayLong" },
        { title: "Month (short)", value: "monthShort" },
        { title: "Month (long)", value: "monthLong" },
        { title: "Calendar (ASCII month)", value: "calendar" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
  ],
  execute: (ctx) => ({
    output: generateFakeDateTime((ctx.params.field as FakeDateTimeField) || "date", parseCount(ctx.params.count, 5)),
  }),
};

export const generateFakeThingsTextCommand: CommandDefinition = {
  id: "textPowerTools.generateFakeThingsText",
  cliName: "cmd-generate-fake-things-text",
  title: "Generate Fake Things & Text",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["faker", "fake", "color", "food", "animal", "word", "sentence", "paragraph", "lorem", "ipsum"],
  parameters: [
    {
      name: "field",
      label: "Field",
      type: "select",
      defaultValue: "loremParagraph",
      requireInlineSelection: true,
      options: [
        { title: "Color", value: "color" },
        { title: "Food", value: "food" },
        { title: "Animal", value: "animal" },
        { title: "Word", value: "word" },
        { title: "Sentence", value: "sentence" },
        { title: "Paragraph", value: "paragraph" },
        { title: "Lorem Sentence", value: "loremSentence" },
        { title: "Lorem Paragraph", value: "loremParagraph" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
  ],
  execute: (ctx) => {
    const field = (ctx.params.field as FakeThingsTextField) || "loremParagraph";
    const max = field === "loremSentence" || field === "loremParagraph" ? MAX_LOREM_COUNT : undefined;
    return {
      output: generateFakeThingsText(field, parseCount(ctx.params.count, 5, max), ctx.settings),
    };
  },
};

export const GENERATE_FAKE_COMMANDS: CommandDefinition[] = [
  generateFakePersonCommand,
  generateFakeLocationCommand,
  generateFakeInternetCommand,
  generateFakeDateTimeCommand,
  generateFakeThingsTextCommand,
];
